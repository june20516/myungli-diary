"""두 운의 겹침 (#1903, spec 7절)."""

from collections.abc import Callable

import pytest

from myungli_engine.domain.enums import OverlapKind
from myungli_engine.domain.models import Pillar
from myungli_engine.rules.luck_overlap import overlap_kind


@pytest.mark.parametrize(
    ("second", "expected"),
    [
        ("丁未", OverlapKind.PILLAR),
        ("丁巳", OverlapKind.STEM),
        ("己未", OverlapKind.BRANCH),
        ("甲子", None),
    ],
)
def test_overlap_with_jeongmi(
    pillar_of: Callable[[str], Pillar], second: str, expected: OverlapKind | None
) -> None:
    assert overlap_kind(pillar_of("丁未"), pillar_of(second)) is expected
