"""해와 달의 흐름 세 단계 (#1903, spec 6절).

용신을 돕는 운을 반기고 해치는 운을 꺼리는 것은 『三命通會』 「論大運」("損用神者欲運制之益用神者欲運生之")이고,
해와 달로 넓혀 셋으로 나누는 법은 명리일기 해석이다.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Final

from myungli_engine.domain.enums import LuckFlow
from myungli_engine.rules.personal import PersonalRole

_ROLE_DIRECTIONS: Final[Mapping[PersonalRole, int]] = {
    PersonalRole.YONGSIN: 1,
    PersonalRole.HUISIN: 1,
    PersonalRole.NEUTRAL: 0,
    PersonalRole.GISIN: -1,
}
_FLOWS: Final[Mapping[int, LuckFlow]] = {1: LuckFlow.GOOD, 0: LuckFlow.NEUTRAL, -1: LuckFlow.CAUTION}


def agreed_direction(stem: int, branch: int) -> int:
    """천간과 지지의 방향(1, 0, -1)을 합친다. 한쪽이 0이면 다른 쪽을 따르고, 서로 반대면 0이다."""
    if stem == 0:
        return branch
    if branch in (0, stem):
        return stem
    return 0


def luck_flow(stem: PersonalRole, branch: PersonalRole) -> LuckFlow:
    return _FLOWS[agreed_direction(_ROLE_DIRECTIONS[stem], _ROLE_DIRECTIONS[branch])]
