"""한눈에와 끝난 달의 글이 빠짐없이 있는지 지킵니다(W109, AQ10-R5). 짝이 하나라도 없으면 그 사람의 리포트가 만들어지지 않습니다."""

import re
from pathlib import Path

import yaml

CONTENT = Path(__file__).parents[2] / "content/ko/new_year.yaml"
BRANCHES = ("in", "myo", "jin", "sa", "o", "mi", "shin", "yu", "sul", "hae", "ja", "chuk")
# 천간마다 한눈에에 나올 수 없는 달입니다. 엔진 규칙에서 나온 목록입니다(core, #2035).
# 해가 시작한 뒤에 만든 리포트까지 세어 좋은 달 여섯을 더했습니다(server #2068, AQ11).
NEVER_GOOD = {
    "gap": "in myo jin", "eul": "in myo jin", "byeong": "", "jeong": "", "mu": "", "gi": "",
    "gyeong": "", "sin": "", "im": "", "gye": "",
}
NEVER_CAUTION = {
    "gap": "sa shin yu sul hae", "eul": "sa shin yu sul hae",
    "byeong": "sa hae ja chuk", "jeong": "sa hae ja chuk",
    "mu": "in myo sa hae", "gi": "in myo sa hae",
    "gyeong": "sa o hae", "sin": "sa o hae", "im": "sa hae", "gye": "jin sa mi hae",
}
# 지나온 달로 나올 수 없는 짝입니다. 마지막 달(축월)은 리포트 기간 안에 끝나지 않아 늘 없습니다(core #2067).
NEVER_PAST = {
    "plain": {"mu": "jin", "gi": "jin"},
    "good": {},
    "caution": {
        "gap": "shin yu sul", "eul": "shin yu sul", "byeong": "hae ja", "jeong": "hae ja",
        "mu": "in myo", "gi": "in myo", "gyeong": "sa o", "sin": "sa o", "gye": "jin mi",
    },
}
AGES = ("", ".teen", ".senior")
GLANCE_MAX = 48
LONGEST_DATE = "12월 8일"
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
    assert len(pairs) == 196
    expected = {f"new_year_2027.glance.{pair}{age}" for pair in pairs for age in AGES}
    passed = {f"new_year_2027.glance.{day_stem}.passed" for day_stem in NEVER_GOOD}
    assert expected == {
        key for key in texts if key.startswith("new_year_2027.glance.") and key.removesuffix(".teen").removesuffix(".senior") not in passed
    }


def test_glance_fits_two_lines() -> None:
    assert not [
        key for key, text in load().items()
        if key.startswith("new_year_2027.glance.") and len(text.replace("{month_date}", LONGEST_DATE)) > GLANCE_MAX
    ]


def past_pairs() -> list[str]:
    return [
        f"{day_stem}.{branch}" + ("" if level == "plain" else f".{level}")
        for level, never in NEVER_PAST.items()
        for day_stem in NEVER_GOOD
        for branch in BRANCHES
        if branch != "chuk" and branch not in never.get(day_stem, "").split()
    ]


def test_every_past_pair_exists_for_each_age() -> None:
    pairs = past_pairs()
    assert len(pairs) == 308
    expected = {f"new_year_2027.month_past.{pair}{age}" for pair in pairs for age in AGES}
    assert expected == {key for key in load() if key.startswith("new_year_2027.month_past.")}


def test_past_months_are_not_repeated() -> None:
    """같은 글이 두 짝에 있으면 나란히 놓고 읽는 사람이 바로 알아봅니다(E20)."""
    past = [text for key, text in load().items() if key.startswith("new_year_2027.month_past.")]
    assert len(past) == len(set(past))


def test_particles_follow_the_year() -> None:
    """ "올해"를 "2027년"으로 바꾸면 받침이 생겨 뒤에 오는 조사가 달라집니다."""
    wrong = re.compile(r"\d년(와|를|는|가)(?=[ ,.])")
    assert not [key for key, text in load().items() if wrong.search(text)]
