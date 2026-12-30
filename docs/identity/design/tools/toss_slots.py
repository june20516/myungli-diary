"""토스판 글 자리(`web/toss/slots.json`)를 검사하고 상한(`cap`, `max`)과 글 자리 표(`web/toss/slots.md`)를 만든다(#1907).

자리마다 글자 스타일, 좌우로 빼는 폭(`inset`)이나 고정 폭(`width`), 줄 수가 사실이고 상한은 여기서 계산한다:
  한 줄 글자 수 = floor(줄 폭 / (글꼴 크기 x 한글 '가' 폭 비율 + 자간)), cap = 한 줄 글자 수 x 줄 수 [320폭, 390폭]
  max = 320폭 cap - 채움 값(`fill`: 이름, 날짜 등)의 가장 긴 글자 수. writing이 지킬 고정 글의 상한이다.
줄 수는 글을 쓸 때의 목표이고 화면은 글을 자르지 않는다(말줄임 없음, 글자 확대 200%에서도 줄이 늘 뿐이다).

사용(저장소 루트):
  python3 docs/identity/design/tools/toss_slots.py           # 검사(다르면 종료 코드 1)
  python3 docs/identity/design/tools/toss_slots.py --write   # cap, max와 slots.md를 다시 씀
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

DESIGN = Path(__file__).resolve().parents[1]
TOSS = DESIGN / "web/toss"
SLOTS = TOSS / "slots.json"
IA = DESIGN.parents[1] / "ia/toss.json"
TYPOGRAPHY = DESIGN / "tokens/typography.tokens.json"
SOURCES = {"ui": "화면 문구", "content": "리포트 문장"}
COMPUTED = ("cap", "max")


def load(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def text_styles(spec: dict) -> dict[str, dict]:
    """토큰의 `type.*`와 토스판에만 있는 `localTypes`를 같은 모양으로 모은다."""
    styles = dict(spec["localTypes"])

    def walk(node: dict, path: str) -> None:
        value = node.get("$value")
        if isinstance(value, dict):
            styles[path] = {
                "font": "sentence" if "sentence" in value["fontFamily"] else "ui",
                "size": value["fontSize"]["value"],
                "weight": value["fontWeight"],
                "lineHeight": value["lineHeight"],
                "letterSpacing": value["letterSpacing"]["value"],
            }
            return
        for key, child in node.items():
            if isinstance(child, dict):
                walk(child, f"{path}.{key}")

    walk(json.loads(TYPOGRAPHY.read_text(encoding="utf-8"))["type"], "type")
    return styles


def widths(spec: dict, slot: dict) -> list[int]:
    return slot.get("width") or [viewport - slot["inset"] for viewport in spec["viewports"]]


def capacity(spec: dict, slot: dict, styles: dict[str, dict]) -> list[int]:
    style = styles[slot["type"]]
    char = style["size"] * spec["fonts"][style["font"]]["em"] + style["letterSpacing"]
    return [math.floor(width / char) * slot["lines"] for width in widths(spec, slot)]


def with_limits(spec: dict) -> dict:
    styles = text_styles(spec)
    slots = []
    for slot in spec["slots"]:
        cap = capacity(spec, slot, styles)
        facts = {key: value for key, value in slot.items() if key not in COMPUTED}
        slots.append({**facts, "cap": cap, "max": cap[0] - sum(slot.get("fill", {}).values())})
    return {**spec, "slots": slots}


def dump(spec: dict) -> str:
    """사람이 읽기 쉽게: 위 칸은 들여 쓰고, 자리는 한 줄에 하나."""
    head = {key: value for key, value in spec.items() if key != "slots"}
    rows = ",\n".join("    " + json.dumps(slot, ensure_ascii=False) for slot in spec["slots"])
    return json.dumps(head, ensure_ascii=False, indent=2)[:-2] + ',\n  "slots": [\n' + rows + "\n  ]\n}\n"


# 다른 화면의 버튼 없이 나오는 화면: 첫 화면, 그리다가 오류가 났을 때의 화면
OPENS_BY_ITSELF = {"toss-home", "toss-reopen"}


def errors(spec: dict, ia: dict) -> list[str]:
    out: list[str] = []
    styles = text_styles(spec)
    in_ia = {slot["id"]: screen["id"] for screen in ia["screens"] for slot in screen["slots"]}
    names = [slot["slot"] for slot in spec["slots"]]
    out += [f"{name}: 자리 이름이 겹침" for name in sorted({n for n in names if names.count(n) > 1})]
    out += [f"{name}: toss.json에만 있음" for name in in_ia if name not in names]
    out += [f"{name}: slots.json에만 있음" for name in names if name not in in_ia]
    if set(spec["states"]) != {screen["id"] for screen in ia["screens"]}:
        out.append("states의 화면이 toss.json과 다름")
    for slot in spec["slots"]:
        name = slot["slot"]
        if slot["type"] not in styles:
            out.append(f"{name}: 모르는 글자 스타일 {slot['type']}")
            continue
        unknown = set(slot.get("states", [])) - set(spec["states"].get(in_ia.get(name, ""), {}))
        if unknown:
            out.append(f"{name}: 모르는 상태 {sorted(unknown)}")
        limits = with_limits({**spec, "slots": [slot]})["slots"][0]
        if limits["max"] < 2:
            out.append(f"{name}: 고정 글이 두 자도 들어가지 않음(max {limits['max']})")
    screen_ids = {screen["id"] for screen in ia["screens"]}
    reached = OPENS_BY_ITSELF | {exit_["to"] for screen in ia["screens"] for exit_ in screen["exits"]}
    out += [f"{screen}: 들어오는 길이 없음" for screen in sorted(screen_ids - reached)]
    return out


def table(spec: dict, ia: dict) -> str:
    styles = text_styles(spec)
    by_name = {slot["slot"]: slot for slot in spec["slots"]}
    lines = [
        "# 토스판 글 자리 표",
        "",
        "`tools/toss_slots.py --write`가 `slots.json`과 `docs/ia/toss.json`에서 만듭니다. 손으로 고치지 않습니다. 읽는 법은 [`README.md`](README.md)에 있습니다.",
    ]
    for screen in ia["screens"]:
        states = ", ".join(f"`{key}` {note}" for key, note in spec["states"][screen["id"]].items())
        lines += [
            "", f"## {screen['id']}: {screen['title']}", "", f"상태: {states}", "",
            "| 자리 | 누가 | 하는 말 | 상한(자) | 채움 | 줄 | 스타일 | 폭 320 / 390 | 나오는 상태 |",
            "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
        ]
        for ia_slot in screen["slots"]:
            slot = by_name[ia_slot["id"]]
            style = styles[slot["type"]]
            fill = ", ".join(f"{key} {size}" for key, size in slot.get("fill", {}).items())
            items = slot.get("items")
            count = "" if not items else f" ({items[0]}개)" if items[0] == items[1] else f" ({items[0]}~{items[1]}개)"
            note = f". {slot['note']}" if "note" in slot else ""
            narrow, wide = widths(spec, slot)
            lines.append(
                f"| `{ia_slot['id']}` | {SOURCES[ia_slot['source']]} | {ia_slot['role']}{count}{note} | **{slot['max']}** "
                f"| {fill} | {slot['lines']} | `{slot['type']}` {style['size']} | {narrow} / {wide} "
                f"| {', '.join(slot.get('states', [])) or '늘'} |"
            )
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    spec, ia = load(SLOTS), load(IA)
    problems = errors(spec, ia)
    if not problems:
        outputs = {"slots.json": dump(with_limits(spec)), "slots.md": table(with_limits(spec), ia)}
        for name, text in outputs.items():
            path = TOSS / name
            if args.write:
                path.write_text(text, encoding="utf-8")
            elif not path.exists() or path.read_text(encoding="utf-8") != text:
                problems.append(f"{name}이 계산과 다름. --write로 다시 만듦")
    print("\n".join(problems) or f"OK: 화면 {len(ia['screens'])}개, 글 자리 {len(spec['slots'])}개")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
