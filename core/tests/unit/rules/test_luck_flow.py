"""해와 달의 흐름 (#1903, spec 6절)."""

import pytest

from myungli_engine.domain.enums import LuckFlow
from myungli_engine.rules.luck_flow import agreed_direction, luck_flow
from myungli_engine.rules.personal import PersonalRole

HELPFUL = (PersonalRole.YONGSIN, PersonalRole.HUISIN)


@pytest.mark.parametrize(
    ("stem", "branch", "expected"),
    [
        (1, 1, 1),
        (1, 0, 1),
        (1, -1, 0),
        (0, 1, 1),
        (0, 0, 0),
        (0, -1, -1),
        (-1, 1, 0),
        (-1, 0, -1),
        (-1, -1, -1),
    ],
)
def test_agreed_direction(stem: int, branch: int, expected: int) -> None:
    assert agreed_direction(stem, branch) == expected


@pytest.mark.parametrize("helpful", HELPFUL)
@pytest.mark.parametrize("other", HELPFUL)
def test_two_helpful_roles_are_good(helpful: PersonalRole, other: PersonalRole) -> None:
    assert luck_flow(helpful, other) is LuckFlow.GOOD


@pytest.mark.parametrize("helpful", HELPFUL)
def test_helpful_role_with_others(helpful: PersonalRole) -> None:
    assert luck_flow(helpful, PersonalRole.NEUTRAL) is LuckFlow.GOOD
    assert luck_flow(PersonalRole.NEUTRAL, helpful) is LuckFlow.GOOD
    assert luck_flow(helpful, PersonalRole.GISIN) is LuckFlow.NEUTRAL
    assert luck_flow(PersonalRole.GISIN, helpful) is LuckFlow.NEUTRAL


def test_gisin_and_neutral_roles() -> None:
    assert luck_flow(PersonalRole.GISIN, PersonalRole.GISIN) is LuckFlow.CAUTION
    assert luck_flow(PersonalRole.GISIN, PersonalRole.NEUTRAL) is LuckFlow.CAUTION
    assert luck_flow(PersonalRole.NEUTRAL, PersonalRole.GISIN) is LuckFlow.CAUTION
    assert luck_flow(PersonalRole.NEUTRAL, PersonalRole.NEUTRAL) is LuckFlow.NEUTRAL
