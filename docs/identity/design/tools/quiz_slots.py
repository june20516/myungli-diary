"""셀프 테스트 v2 글 자리 표(`web/quiz/<테스트>/slots-v2.json`)를 검사하고 README 표를 만든다(AQ2, F12).

자리마다 줄 폭(360폭, 412폭), 글꼴 크기, 줄 수가 사실이고, 상한 글자 수(`cap`)는 여기서 계산한다:
  한 줄 글자 수 = floor(줄 폭 / (글꼴 크기 x 한글 '가' 폭 비율)), 상한 = 한 줄 글자 수 x 줄 수.
한글 '가'만으로 채울 때의 정확한 값이다(web e2e의 상한 길이 문장). 띄어쓰기, 숫자, 문장 부호는 '가'보다 좁아
실제 문장은 더 들어간다. 넘침 판정은 실제로 그린 줄 수(web e2e, 문장 검토 도구)가 기준이다.

사용(저장소 루트):
  python3 docs/identity/design/tools/quiz_slots.py           # 검사: JSON 규칙, cap, README 표가 맞는지(다르면 종료 코드 1)
  python3 docs/identity/design/tools/quiz_slots.py --write   # JSON의 cap과 README 표를 다시 씀
  python3 docs/identity/design/tools/quiz_slots.py --copy    # writing 생성 원고를 글자 종류별 폭으로 줄바꿈해 넘칠 값(참고, 종료 코드 0)
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections.abc import Iterator
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
QUIZ_DIR = REPO / "docs/identity/design/web/quiz"
COPY_DIR = REPO / "docs/identity/writing/generated/social"
TESTS = ("new-year-resolution", "new-year-hobby")
START = "<!-- quiz-slots-v2:start (tools/quiz_slots.py --write) -->"
END = "<!-- quiz-slots-v2:end -->"

OVERFLOW = {
    "wrap": "줄바꿈, {lines}줄 넘으면 끝 줄 말줄임",
    "shrink": "한 줄, 넘으면 {min}px까지 줄임, 그래도 넘으면 말줄임",
    "wrap-shrink": "줄바꿈, {lines}줄 넘으면 {min}px까지 줄임, 그래도 넘으면 끝 줄 말줄임",
    "fixed": "고정 그림(원고가 바뀌면 design이 다시 그림)",
}
STATES = {
    "start", "question", "birth", "wait",
    "result-basic", "result-shared", "result-mine-birth", "result-mine-nobirth", "result-match",
    "result-pair", "save", "save-pair", "og", "og-start",
}
REQUIRED = ("slot", "keys", "states", "font", "size", "width", "lines", "overflow")


def spec_path(test: str) -> Path:
    return QUIZ_DIR / test / "slots-v2.json"


def load(test: str) -> dict:
    return json.loads(spec_path(test).read_text(encoding="utf-8"))


def dump(spec: dict) -> str:
    """사람이 읽기 쉽게: 위 칸은 들여 쓰고, 자리는 한 줄에 하나."""
    head = {k: v for k, v in spec.items() if k != "slots"}
    lines = json.dumps(head, ensure_ascii=False, indent=2)[:-2].splitlines()
    slots = ",\n".join("    " + json.dumps(slot, ensure_ascii=False) for slot in spec["slots"])
    return "\n".join(lines) + ',\n  "slots": [\n' + slots + "\n  ]\n}\n"


def with_caps(spec: dict) -> dict:
    """자리마다 cap(360폭, 412폭 상한 글자 수)을 계산해 채운 사본."""
    return {**spec, "slots": [{**slot, "cap": capacity(spec, slot)} for slot in spec["slots"]]}


def per_viewport(value: float | list[float]) -> list[float]:
    """한 값이면 두 폭에 같게, 목록이면 [360폭, 412폭]."""
    return list(value) if isinstance(value, list) else [value, value]


def capacity(spec: dict, slot: dict) -> list[int]:
    """폭마다 상한 글자 수(한글 '가' 기준, 띄어쓰기 포함 셈)."""
    em = spec["fonts"][slot["font"]]["em"]
    sizes, widths = per_viewport(slot["size"]), per_viewport(slot["width"])
    return [math.floor(w / (s * em)) * slot["lines"] for s, w in zip(sizes, widths)]


def errors(spec: dict) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for slot in spec["slots"]:
        name = slot.get("slot", "?")
        for field in REQUIRED:
            if field not in slot:
                out.append(f"{name}: '{field}' 없음")
        if name in seen:
            out.append(f"{name}: 자리 이름이 겹침")
        seen.add(name)
        if not re.fullmatch(r"[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)+", name):
            out.append(f"{name}: 자리 이름은 '<화면>.<칸>' 낙타 표기")
        if slot.get("font") not in spec["fonts"]:
            out.append(f"{name}: 모르는 글꼴 {slot.get('font')}")
        if slot.get("overflow") not in OVERFLOW:
            out.append(f"{name}: 모르는 넘침 처리 {slot.get('overflow')}")
        bad = set(slot.get("states", [])) - STATES
        if bad:
            out.append(f"{name}: 모르는 상태 {sorted(bad)}")
        if slot.get("overflow") in ("shrink", "wrap-shrink"):
            smallest = min(per_viewport(slot.get("size", 0)))
            if not 0 < slot.get("min", 0) < smallest:
                out.append(f"{name}: 줄일 때 최소 크기 'min'은 0보다 크고 글꼴 크기보다 작아야 함")
        if slot.get("overflow") == "shrink" and slot.get("lines") != 1:
            out.append(f"{name}: shrink는 한 줄 자리")
        if "items" in slot:
            items = slot["items"]
            valid = isinstance(items, list) and len(items) == 2 and all(isinstance(n, int) for n in items)
            if not (valid and 1 <= items[0] <= items[1]):
                out.append(f"{name}: 'items'는 [최소, 최대] 항목 수(1 이상, 최소 ≤ 최대)")
            if not all(key.endswith("[]") for key in slot.get("keys", [])):
                out.append(f"{name}: 'items'는 목록 키(끝이 '[]')에만 둠")
        measurable = all(f in slot for f in ("size", "width", "lines")) and slot.get("font") in spec["fonts"]
        if measurable and min(capacity(spec, slot)) <= 0:
            out.append(f"{name}: 한 줄에 한 자도 들어가지 않음")
    return out


def table(spec: dict) -> str:
    fonts = spec["fonts"]
    rows = [
        "| 자리(`data-slot`) | 원고 키 | 나오는 상태 | 글꼴 | 줄 폭 360 / 412 | 줄 | 상한(자) 360 / 412 | 넘칠 때 |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for slot in spec["slots"]:
        sizes = per_viewport(slot["size"])
        size = f"{fmt(sizes[0])}px" if sizes[0] == sizes[1] else f"{fmt(sizes[0])}~{fmt(sizes[1])}px"
        widths = per_viewport(slot["width"])
        cap = capacity(spec, slot)
        handling = OVERFLOW[slot["overflow"]].format(lines=slot["lines"], min=fmt(slot.get("min", 0)))
        notes = [f"항목 {slot['items'][0]}~{slot['items'][1]}개"] if "items" in slot else []
        notes += [slot["note"]] if slot.get("note") else []
        note = f" {', '.join(notes)}" if notes else ""
        rows.append(
            f"| `{slot['slot']}` | {', '.join(f'`{k}`' for k in slot['keys'])} | {', '.join(slot['states'])} "
            f"| {fonts[slot['font']]['name']} {size} | {fmt(widths[0])} / {fmt(widths[1])} | {slot['lines']} "
            f"| {cap[0]} / {cap[1]} | {handling}.{note} |"
        )
    return "\n".join(rows)


def fmt(value: float) -> str:
    return f"{value:g}"


def readme_path(test: str) -> Path:
    return QUIZ_DIR / test / "README.md"


def with_table(readme: str, body: str) -> str:
    if START not in readme or END not in readme:
        raise SystemExit(f"README에 표 자리 표시({START} ... {END})가 없음")
    head, rest = readme.split(START, 1)
    _, tail = rest.split(END, 1)
    return f"{head}{START}\n{body}\n{END}{tail}"


def values(node: object, path: list[str]) -> Iterator[str]:
    """원고 키 경로(`ui.title`, `results[].name`, `year.*.text`, `results[].why[]`)의 글 값을 모두 낸다."""
    for found in nodes(node, path):
        for item in found if isinstance(found, list) else [found]:
            if isinstance(item, str):
                yield item


def list_sizes(copy: dict, path: list[str]) -> Iterator[int]:
    """끝이 `[]`인 키 경로(`results[].why[]`)에서 목록마다 항목 수를 낸다(결과 하나의 why가 몇 줄인지)."""
    *parents, last = path
    for parent in nodes(copy, parents):
        child = parent.get(last[:-2]) if isinstance(parent, dict) else None
        if isinstance(child, list):
            yield len(child)


def nodes(node: object, path: list[str]) -> Iterator[object]:
    """키 경로를 따라간 노드를 모두 낸다(`[]`는 목록 항목마다, `[n]`은 n번째 항목 하나(0부터), `*`는 사전 값마다)."""
    if not path:
        yield node
        return
    head, rest = path[0], path[1:]
    if head == "*":
        if isinstance(node, dict):
            for item in node.values():
                yield from nodes(item, rest)
        return
    indexed = INDEXED.fullmatch(head)
    if indexed:
        child = node.get(indexed.group(1)) if isinstance(node, dict) else None
        index = int(indexed.group(2))
        if isinstance(child, list) and index < len(child):
            yield from nodes(child[index], rest)
        return
    many = head.endswith("[]")
    child = node.get(head[:-2] if many else head) if isinstance(node, dict) else None
    if child is None:
        return
    for item in child if many and isinstance(child, list) else [child]:
        yield from nodes(item, rest)


INDEXED = re.compile(r"(\w+)\[(\d+)\]")

# 자리 채움을 가장 긴 쪽으로 바꿀 값: 숫자는 참여자 수, 그 밖(대상, 취미 이름)은 한글 여섯 자
FILL_NUMBER = "123,456"
FILL_NAME = "가나다라마바"


def fill(text: str, values: dict[str, str]) -> str:
    """자리 채움(`{n}`, `{name:으로}`)을 가장 긴 값으로 바꾼다. 자리의 `fill`이 먼저, 없으면 기본값."""
    def pick(match: re.Match[str]) -> str:
        name = match.group(1).split(":")[0]
        return values.get(name, FILL_NUMBER if name == "n" else FILL_NAME)
    return re.sub(r"\{([^}]*)\}", pick, text)


def char_width(char: str, widths: dict) -> float:
    if char == " ":
        return widths["space"]
    if "가" <= char <= "힣":
        return widths["hangul"]
    if char.isdigit():
        return widths["digit"]
    if char.isascii() and char.islower():
        return widths["latin"]
    if char.isascii() and char.isupper():
        return widths["upper"]
    if char.isascii():
        return widths["punct"]
    return widths["other"]


# 구 묶음(web/quiz/v2.md 6절): 어절 사이에서 꺾되, 아래 짝은 한 덩어리로 둔다.
# 1. 수: 숫자 어절("100만", "2027")과 수 관형사는 다음 어절과 묶는다("100만 원", "한 권", "첫 주").
NUMBER = re.compile(r"[0-9][0-9,.]*(만|천|억|조)?")
NUMERAL_WORDS = frozenset("한 두 세 네 다섯 여섯 일곱 여덟 아홉 열 스무 몇 첫".split())
TAIL = r"[.,!?~…\"']*"
# 2. 의존 명사: 앞 어절이 관형형(끝 글자 받침 ㄹ, ㄴ)일 때만 붙는다("할 수", "어릴 때", "쓴 만큼").
#    "수"는 받침 ㄹ 뒤만(오행 "수", "수다"와 구별).
DEPENDENT_NOUN = re.compile(r"(?:것|거|줄|적|때|만큼|뿐|듯|채)(?:이|가|을|를|은|는|도|에|만|예요|이에요|야|다|처럼|부터)?" + TAIL)
DEPENDENT_SU = re.compile(r"수(?:가|도|는|를|밖에)?" + TAIL)
# 3. '대해' 같은 말: 앞 어절에 늘 붙는다("나에 대해").
POSTPOSITION_LIKE = re.compile(r"(?:대해|대한|위해|위한|통해)(?:서|도|선)?" + TAIL)
# 4. 보조 용언: 앞 어절이 연결 어미 -아/-어(받침 없는 끝 글자, 모음 ㅏ ㅓ ㅕ ㅘ ㅝ ㅐ)일 때만 붙는다("알려 주세요", "걸어 보기").
AUXILIARY = re.compile(r"(?:줘|봐|(?:주|보|두|놓)(?:세요|요|기|자|까요|고|서|면|는|던|ㄹ)|줄|볼|둘)" + TAIL)
# 5. 글자(한글, 자모, 숫자, 영문)가 없는 어절(이모지, 기호)은 앞 어절에 붙는다("궁합! 💞").
WORDLESS = re.compile(r"[^0-9A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+")
HANGUL_BASE = 0xAC00
CONNECTIVE_VOWELS = frozenset((0, 4, 6, 9, 14, 1))  # ㅏ ㅓ ㅕ ㅘ ㅝ ㅐ(중성 번호)
RIEUL, NIEUN = 8, 4  # 종성 번호


def _last_syllable(word: str) -> tuple[int, int] | None:
    """어절 끝 문장 부호를 뗀 마지막 한글 글자의 (중성, 종성) 번호. 한글이 아니면 None."""
    core = word.rstrip(".,!?~…\"'")
    if not core or not "가" <= core[-1] <= "힣":
        return None
    code = ord(core[-1]) - HANGUL_BASE
    return (code // 28) % 21, code % 28


def binds_to_previous(previous: str, word: str) -> bool:
    if word in NUMERAL_WORDS:
        return False
    if WORDLESS.fullmatch(word) or POSTPOSITION_LIKE.fullmatch(word):
        return True
    last = _last_syllable(previous)
    if last is None:
        return False
    vowel, final = last
    if DEPENDENT_SU.fullmatch(word):
        return final == RIEUL
    if DEPENDENT_NOUN.fullmatch(word):
        return final in (RIEUL, NIEUN)
    if AUXILIARY.fullmatch(word):
        return final == 0 and vowel in CONNECTIVE_VOWELS
    return False


def phrase_groups(text: str) -> list[str]:
    """띄어쓰기로 나눈 어절을 줄바꿈 덩어리로 묶는다(v2.md 6절). 덩어리 안 띄어쓰기에서는 꺾지 않는다."""
    groups: list[str] = []
    previous = ""
    bind_next = False
    for word in text.split():
        if groups and (bind_next or binds_to_previous(previous, word)):
            groups[-1] += " " + word
        else:
            groups.append(word)
        previous = word
        bind_next = bool(NUMBER.fullmatch(word)) or word in NUMERAL_WORDS
    return groups


def break_lines(text: str, width: float, size: float, widths: dict) -> list[str]:
    """`word-break: keep-all`과 구 묶음처럼 덩어리 사이 띄어쓰기에서만 꺾고, 줄보다 긴 덩어리는 글자 단위로 꺾는다."""
    lines: list[str] = [""]
    used = 0.0
    space = widths["space"] * size

    def measure(piece: str) -> float:
        return sum(char_width(c, widths) for c in piece) * size

    for group in phrase_groups(text):
        group_width = measure(group)
        if used and used + space + group_width <= width:
            lines[-1] += " " + group
            used += space + group_width
            continue
        if used:
            lines.append("")
            used = 0.0
        for piece in group if group_width > width else [group]:
            piece_width = measure(piece)
            if used and used + piece_width > width:
                lines.append("")
                used = 0.0
            lines[-1] += piece
            used += piece_width
    return lines


def count_lines(text: str, width: float, size: float, widths: dict) -> int:
    """줄 수(`break_lines`)."""
    return len(break_lines(text, width, size, widths))


def fits(slot: dict, spec: dict, text: str, size: float) -> bool:
    widths = spec["fonts"][slot["font"]]["widths"]
    width = per_viewport(slot["width"])[0]
    parts = text.split("/") if slot.get("slash") else [text]
    return sum(count_lines(part, width, size, widths) for part in parts) <= slot["lines"]


def over_copy(spec: dict, copy: dict) -> list[str]:
    """360폭에서 원래 크기로 줄 상한을 넘는 원고 값과, 줄이면 들어가는지(`min`). `items`가 있으면 목록마다 항목 수도 본다."""
    out: list[str] = []
    for slot in spec["slots"]:
        if "items" in slot:
            low, high = slot["items"]
            for key in slot["keys"]:
                for count in list_sizes(copy, key.split(".")):
                    if not low <= count <= high:
                        out.append(f"{slot['slot']} {key}: 항목 {count}개, {low}~{high}개 밖")
        if slot["overflow"] == "fixed":
            continue
        size = per_viewport(slot["size"])[0]
        for key in slot["keys"]:
            for text in values(copy, key.split(".")):
                filled = fill(text, slot.get("fill", {}))
                if fits(slot, spec, filled, size):
                    continue
                shrinks = slot["overflow"] in ("shrink", "wrap-shrink") and fits(slot, spec, filled, slot["min"])
                verdict = f"{fmt(slot['min'])}px로 줄이면 들어감" if shrinks else "말줄임됨"
                out.append(f"{slot['slot']} {key}: {fmt(size)}px {slot['lines']}줄 넘음, {verdict} '{text}'")
    return out


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--write", action="store_true", help="README 표를 다시 씀")
    parser.add_argument("--copy", action="store_true", help="원고 값 중 어림 상한을 넘는 것을 보임(참고)")
    args = parser.parse_args()
    failed = False
    for test in TESTS:
        spec = load(test)
        problems = errors(spec)
        for problem in problems:
            print(f"{test}: {problem}")
        failed |= bool(problems)
        if problems:
            continue
        path = readme_path(test)
        readme = path.read_text(encoding="utf-8")
        wanted = with_table(readme, table(spec))
        wanted_spec = dump(with_caps(spec))
        if args.write:
            path.write_text(wanted, encoding="utf-8")
            spec_path(test).write_text(wanted_spec, encoding="utf-8")
        else:
            if wanted != readme:
                print(f"{test}: README 표가 slots-v2.json과 다름(--write로 다시 씀)")
                failed = True
            if wanted_spec != spec_path(test).read_text(encoding="utf-8"):
                print(f"{test}: slots-v2.json의 cap이나 서식이 계산과 다름(--write로 다시 씀)")
                failed = True
        if args.copy:
            copy = json.loads((COPY_DIR / spec["copy"] / "ko.json").read_text(encoding="utf-8"))
            for line in over_copy(spec, copy):
                print(f"{test} 참고: {line}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
