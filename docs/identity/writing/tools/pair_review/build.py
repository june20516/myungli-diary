"""결과 쌍 한 줄 검토 페이지의 data.json을 만들고 고칩니다(라운드 R52, guide/social-pair-lines.md).

명령:
  init    결과와 쌍이 든 JSON(브리프 재료 JSON 또는 mlw 생성물)에서 첫 검토 데이터를 만듭니다.
  apply   앞 data.json에 고친 줄(overlay)을 합쳐 다음 구간 데이터를 만듭니다.
  export  data.json을 브리프 반환 형식({"pairs": [{a, b, case, line}]})으로 내보냅니다.

표준 라이브러리만 씁니다. 모든 명령은 끝에 공통 검사(길이, 금지 글자, 점수 말, 끝 문장부호, 같은 줄)를 출력합니다.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

BANNED_CHARS = "—–·"  # D93: 긴 대시, 범위 대시, 가운뎃점
DEFAULT_SCORE_WORDS = ("궁합", "퍼센트", "%")
LINE_ENDINGS = (".", "?", "!", "~")
PREV_KINDS = ("note", "text", "alt", "long", "same", "keep", "final")

Data = dict[str, Any]


def read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, value: Any) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False) + "\n", encoding="utf-8")


def result_items(source: Data) -> list[dict[str, str]]:
    """결과 목록. 브리프 재료는 범주 이름(hobbies 등)을 키로 쓰므로 results가 없으면 첫 목록 키를 씁니다."""
    for key in ("results", "items"):
        if isinstance(source.get(key), list):
            return [{"id": r["id"], "name": r["name"]} for r in source[key]]
    for key, value in source.items():
        if key not in ("pairs", "cases") and isinstance(value, list) and value and "id" in value[0]:
            return [{"id": r["id"], "name": r["name"]} for r in value]
    raise SystemExit("결과 목록(results, items 또는 id와 name이 있는 목록)을 찾지 못했습니다")


def case_names(raw: Any) -> dict[str, str]:
    """유형 이름. {"1": "결과물이 상대 준비물: 설명"} 꼴이면 콜론 앞만 씁니다."""
    cases = raw.get("cases", raw) if isinstance(raw, dict) else {}
    return {str(k): str(v).split(":")[0].strip() for k, v in cases.items()}


def sections(pairs: list[Data], order: list[str], size: int) -> list[Data]:
    """첫 결과 기준으로 이어 붙여 size쌍 안팎의 구간을 만듭니다. 한 결과의 쌍은 한 구간에 둡니다."""
    by_first = Counter(p["a"] for p in pairs)
    groups: list[list[str]] = [[]]
    count = 0
    for item in order:
        if count >= size and groups[-1]:
            groups.append([])
            count = 0
        groups[-1].append(item)
        count += by_first[item]
    return [{"n": n, "items": g, "size": sum(by_first[i] for i in g)} for n, g in enumerate(groups, 1)]


def init(args: argparse.Namespace) -> Data:
    source = read_json(args.source)
    items = result_items(source)
    names = {i["id"]: i["name"] for i in items}
    order = [i["id"] for i in items]
    cases = case_names(read_json(args.cases) if args.cases else source)
    pairs = source["pairs"]
    rounds = sections(pairs, order, args.section_size)
    round_of = {item: r["n"] for r in rounds for item in r["items"]}
    out = []
    for p in pairs:
        case = str(p.get("case", ""))
        row = {"a": p["a"], "b": p["b"], "na": names[p["a"]], "nb": names[p["b"]], "case": case,
               "caseName": cases.get(case, ""), "line": p.get("line", ""), "round": round_of[p["a"]]}
        if p.get("idea"):
            row["idea"] = p["idea"]
        out.append(row)
    labels = [{"n": r["n"], "label": f"{names[r['items'][0]]}~{names[r['items'][-1]]}", "size": r["size"],
               "status": "검토할 차례" if r["n"] == 1 else "나중에"} for r in rounds]
    return {"title": args.title, "collection": args.collection, "current": 1, "maxLen": args.max_len,
            "itemLabel": args.item_label, "rounds": labels, "direction": direction(args.direction),
            "items": items, "cases": cases, "pairs": out}


def direction(path: Path | None) -> list[str]:
    """방향 문서의 번호 줄과 별표 줄을 그대로 목록으로 씁니다."""
    if path is None:
        return []
    return [line[2:].strip() for line in path.read_text(encoding="utf-8").splitlines()
            if re.match(r"^(\d+\.|\*) ", line)]


def apply(args: argparse.Namespace) -> Data:
    """overlay: [{"i", "line", "case"?, "alt"?, "unsure"?, "prev": {"kind", "note"?}}].

    prev.line은 지금 줄로 자동으로 채웁니다. --clear-prev면 앞 검토 흔적을 지우고 이번 것만 남깁니다.
    """
    data = read_json(args.data)
    pairs = data["pairs"]
    if args.clear_prev:
        for p in pairs:
            p.pop("prev", None)
    for change in read_json(args.overlay):
        p = pairs[change["i"]]
        prev = change.get("prev")
        if prev:
            if prev["kind"] not in PREV_KINDS:
                raise SystemExit(f"{change['i']}: 알 수 없는 prev.kind {prev['kind']}")
            p["prev"] = {"line": p["line"], **prev}
        p["line"] = change["line"]
        if "case" in change:
            p["case"] = str(change["case"])
            p["caseName"] = data.get("cases", {}).get(p["case"], "")
        for key in ("alt", "unsure"):
            if change.get(key):
                p[key] = change[key]
            else:
                p.pop(key, None)
    if args.collection:
        data["collection"] = args.collection
    if args.current:
        data["current"] = args.current
    for status in args.status or []:
        n, text = status.split("=", 1)
        for r in data["rounds"]:
            if r["n"] == int(n):
                r["status"] = text
    if args.direction:
        data["direction"] = direction(args.direction)
    return data


def problems(data: Data, score_words: tuple[str, ...]) -> list[str]:
    max_len = data.get("maxLen", 36)
    found = []
    lines = [p["line"] for p in data["pairs"]]
    for i, line in enumerate(lines):
        if not line:
            continue
        if len(line) > max_len:
            found.append(f"{i}: {len(line)}자 > {max_len}")
        if any(c in line for c in BANNED_CHARS):
            found.append(f"{i}: 금지 글자(D93)")
        if any(w in line for w in score_words):
            found.append(f"{i}: 점수 말")
        if not line.endswith(LINE_ENDINGS):
            found.append(f"{i}: 끝 문장부호")
    found += [f"같은 줄: {line}" for line, n in Counter(lines).items() if line and n > 1]
    return found


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    p_init = sub.add_parser("init")
    p_init.add_argument("source", type=Path)
    p_init.add_argument("--cases", type=Path, help="유형 이름 JSON(없으면 source의 cases)")
    p_init.add_argument("--title", default="결과 쌍 한 줄, 구간별 검토")
    p_init.add_argument("--item-label", default="결과", help="걸러 보기에 쓸 결과 범주 이름(취미, 종족 등)")
    p_init.add_argument("--collection", default="pairs-r1")
    p_init.add_argument("--section-size", type=int, default=200)
    p_init.add_argument("--max-len", type=int, default=36)
    p_init.add_argument("--direction", type=Path)
    p_apply = sub.add_parser("apply")
    p_apply.add_argument("data", type=Path)
    p_apply.add_argument("overlay", type=Path)
    p_apply.add_argument("--collection")
    p_apply.add_argument("--current", type=int)
    p_apply.add_argument("--status", action="append", help="구간 상태, 예: 2=검토할 차례")
    p_apply.add_argument("--direction", type=Path)
    p_apply.add_argument("--clear-prev", action="store_true")
    p_export = sub.add_parser("export")
    p_export.add_argument("data", type=Path)
    for p in (p_init, p_apply, p_export):
        p.add_argument("--out", type=Path, required=True)
        p.add_argument("--score-words", default=",".join(DEFAULT_SCORE_WORDS))
    args = parser.parse_args(argv)

    if args.command == "export":
        data = read_json(args.data)
        write_json(args.out, {"pairs": [{k: p[k] for k in ("a", "b", "case", "line")} for p in data["pairs"]]})
    else:
        data = init(args) if args.command == "init" else apply(args)
        write_json(args.out, data)
    found = problems(data, tuple(w for w in args.score_words.split(",") if w))
    print(f"{len(data['pairs'])}쌍, 문제 {len(found)}")
    for line in found:
        print(" ", line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
