"""한눈에와 끝난 달의 글이 빠짐없이 있는지 지킵니다(W109, AQ10-R5). 짝이 하나라도 없으면 그 사람의 리포트가 만들어지지 않습니다."""

import re
from pathlib import Path

import yaml

CONTENT = Path(__file__).parents[2] / "content/ko/new_year.yaml"
BRANCHES = ("in", "myo", "jin", "sa", "o", "mi", "shin", "yu", "sul", "hae", "ja", "chuk")
# 천간마다 한눈에에 나올 수 없는 달입니다. 엔진 규칙에서 나온 목록입니다(core, #2035).
NEVER_GOOD = {
    "gap": "in myo jin sa", "eul": "in myo jin sa", "byeong": "o", "jeong": "o", "mu": "", "gi": "",
    "gyeong": "hae", "sin": "hae", "im": "", "gye": "",
}
NEVER_CAUTION = {
    "gap": "sa shin yu sul hae", "eul": "sa shin yu sul hae",
    "byeong": "sa hae ja chuk", "jeong": "sa hae ja chuk",
    "mu": "in myo sa hae", "gi": "in myo sa hae",
    "gyeong": "sa o hae", "sin": "sa o hae", "im": "sa hae", "gye": "jin sa mi hae",
}
GLANCE_MAX = 48
INSTRUCTION = re.compile(r"(보세요|하세요|마세요|두세요)[.]")


def load() -> dict[str, str]:
    return {entry["key"]: entry["text"] for entry in yaml.safe_load(CONTENT.read_text(encoding="utf-8"))}


def glance_pairs() -> list[str]:
    return [
        f"{day_stem}.{branch}.{level}"
        for level, never in (("good", NEVER_GOOD), ("caution", NEVER_CAUTION))
        for day_stem, excluded in never.items()
        for branch in BRANCHES
        if branch not in excluded.split()
    ]


def test_every_glance_pair_exists_for_each_age() -> None:
    texts = load()
    pairs = glance_pairs()
    assert len(pairs) == 190
    expected = {f"new_year_2027.glance.{pair}{age}" for pair in pairs for age in ("", ".teen", ".senior")}
    assert expected == {key for key in texts if key.startswith("new_year_2027.glance.")}


def test_glance_fits_two_lines() -> None:
    assert not [key for key, text in load().items() if ".glance." in key and len(text) > GLANCE_MAX]


def test_past_months_look_back() -> None:
    texts = load()
    for branch in BRANCHES:
        for level in ("", ".good", ".caution"):
            text = texts[f"new_year_2027.month_past.{branch}{level}"]
            assert not INSTRUCTION.search(text), text
