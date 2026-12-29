from itertools import combinations

import pytest

from myungli_engine.chart.positions import Position
from myungli_engine.domain.enums import Branch, Element, Stem
from myungli_engine.domain.models import FourPillars, Pillar
from myungli_engine.rules.triple_hap import TripleHap, complete_triple_hap

TRIPLES = {Element.WATER: "申子辰", Element.WOOD: "亥卯未", Element.FIRE: "寅午戌", Element.METAL: "巳酉丑"}


def _natal(branches: str) -> FourPillars:
    pillars = [Pillar(Stem.GAP, Branch.from_hanja(branch)) for branch in branches]
    return FourPillars(
        year=pillars[0], month=pillars[1], day=pillars[2], hour=pillars[3] if len(pillars) > 3 else None
    )


def _complete(natal: str, year: str, day: str) -> TripleHap | None:
    return complete_triple_hap(_natal(natal), Branch.from_hanja(year), Branch.from_hanja(day))


@pytest.mark.parametrize(("element", "letters"), TRIPLES.items())
def test_day_brings_the_third_letter(element: Element, letters: str) -> None:
    other = "寅" if element is not Element.FIRE else "子"
    for first, second in combinations(letters, 2):
        third = next(letter for letter in letters if letter not in (first, second))
        for day in "子丑寅卯辰巳午未申酉戌亥":
            result = _complete(first + second + other + other, other, day)
            if day == third:
                assert result == TripleHap(
                    element, (Position.YEAR_BRANCH, Position.MONTH_BRANCH), with_year=False
                )
            elif day in letters:
                assert result is None


def test_year_fills_the_second_letter() -> None:
    assert _complete("子亥子子", "未", "卯") == TripleHap(
        Element.WOOD, (Position.MONTH_BRANCH,), with_year=True
    )


def test_year_does_not_count_when_natal_has_two_letters() -> None:
    result = _complete("亥卯子子", "亥", "未")
    assert result is not None
    assert not result.with_year


@pytest.mark.parametrize(
    ("natal", "year", "day"),
    [
        ("亥卯未子", "未", "卯"),  # 원국에서 이미 완성됨
        ("亥子子子", "亥", "卯"),  # 해가 원국과 같은 글자
        ("亥子子子", "未", "未"),  # 날이 해와 같은 글자
        ("子子子子", "未", "卯"),  # 원국에 하나도 없음
    ],
)
def test_not_completed(natal: str, year: str, day: str) -> None:
    assert _complete(natal, year, day) is None


def test_repeated_letter_lists_every_position() -> None:
    result = _complete("亥亥卯", "子", "未")
    assert result is not None
    assert result.natal_positions == (Position.YEAR_BRANCH, Position.MONTH_BRANCH, Position.DAY_BRANCH)
