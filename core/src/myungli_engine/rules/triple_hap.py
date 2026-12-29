"""삼합 완성: 원국에 모자란 삼합의 마지막 글자를 그날 지지가 채우는 것 (AQ9).

세 글자가 모여 국을 이루는 것은 『三命通會』 卷二 "見己酉三合㑹起金局"이다.
원국에 하나뿐이면 해의 지지까지 함께 본다. 해와 날의 글자로 원국을 채운다고 보는 것은 명리일기 해석이다.
"""

from __future__ import annotations

from dataclasses import dataclass

from myungli_engine.chart.positions import BRANCH_POSITIONS, Position
from myungli_engine.constants.relations import TRIPLE_HAP
from myungli_engine.domain.enums import Branch, Element
from myungli_engine.domain.models import FourPillars


@dataclass(frozen=True, slots=True)
class TripleHap:
    element: Element
    natal_positions: tuple[Position, ...]
    with_year: bool  # 해의 지지가 함께 채웠는지


def complete_triple_hap(natal: FourPillars, year: Branch, day: Branch) -> TripleHap | None:
    """그날 지지가 삼합의 마지막 글자이면 돌려준다. 지지는 삼합 하나에만 속하므로 많아야 하나다."""
    element, letters = next((element, letters) for element, letters in TRIPLE_HAP.items() if day in letters)
    pillars = (natal.year, natal.month, natal.day, natal.hour)
    positions = tuple(
        position
        for position, pillar in zip(BRANCH_POSITIONS, pillars, strict=True)
        if pillar is not None and pillar.branch in letters
    )
    natal_letters = {pillar.branch for pillar in pillars if pillar is not None} & letters
    missing = letters - natal_letters
    if missing == {day}:
        return TripleHap(element, positions, with_year=False)
    if natal_letters and year != day and missing == {year, day}:
        return TripleHap(element, positions, with_year=True)
    return None
