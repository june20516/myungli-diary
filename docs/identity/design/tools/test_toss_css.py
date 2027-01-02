"""토스판이 함께 불러오는 모양 파일끼리 이름이 겹쳐 서로의 모습을 바꾸지 않는지 봅니다.

이름 하나만으로 시작하는 규칙(`.after`)은 모든 화면에 닿습니다. 그 이름이 다른 파일에도 있으면 실패합니다.
부품 안으로 좁히거나(`.board .dates`) 태그를 붙입니다(`p.after`). 일부러 나눠 쓰는 이름만 SHARED에 적습니다.
"""
import pathlib
import re
from itertools import permutations

TOSS = pathlib.Path(__file__).resolve().parents[1] / "web/toss"
# web/toss/src/app.tsx가 불러오는 차례
FILES = ("toss.css", "story/story.css", "skin.css", "body.css", "board/board.css")
SHARED = {
    "btn", "bullets", "busy", "caution", "cell", "check", "chip", "cover", "days7", "dialog", "dock", "earth",
    "film", "fire", "fl-a", "fl-d", "full", "give", "good", "hero", "input", "leaf", "leafpage", "lines", "lv-b",
    "lv-d", "mail", "metal", "mini", "mini-legend", "month-list", "months", "name", "neutral", "note", "on-cover",
    "opening", "people", "pick", "picture", "pillars", "quiet", "read", "report", "row", "sheet", "stickers",
    "story", "story-words", "strip", "taste", "text-btn", "thumb", "toast", "two-months-big", "waiting", "water",
    "wood",
}


def selectors(css: str) -> list[str]:
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    heads = [head.strip() for head in re.findall(r"([^{}]+)\{", css)]
    return [one.strip() for head in heads if not head.startswith("@") for one in re.split(r",(?![^(]*\))", head)]


def unscoped(css: str) -> set[str]:
    """이름 하나만으로 시작하는 규칙의 이름. 태그나 다른 이름이 함께 붙으면 좁힌 것으로 봅니다."""
    found = (re.match(r"\.([\w-]+)(?=$|[\s>+~:])", selector) for selector in selectors(css))
    return {match[1] for match in found if match}


def names(css: str) -> set[str]:
    return {name for selector in selectors(css) for name in re.findall(r"\.([a-zA-Z][\w-]*)", selector)}


def overlaps(sheets: dict[str, str]) -> set[str]:
    return {name for one, other in permutations(sheets.values(), 2) for name in unscoped(one) & names(other)}


def test_finds_a_name_that_reaches_another_file():
    assert overlaps({"a": ".after{display:grid}", "b": ".after .mail{margin:0}"}) == {"after"}
    assert overlaps({"a": ".go:focus{color:red}", "b": ".row .go{color:blue}"}) == {"go"}


def test_a_scoped_name_does_not_reach():
    assert overlaps({"a": "p.after{display:grid}.board .dates{gap:4px}", "b": "div.after{margin:0}ul.dates{gap:0}"}) == set()


def test_only_listed_names_are_shared():
    assert overlaps({name: (TOSS / name).read_text() for name in FILES}) == SHARED
