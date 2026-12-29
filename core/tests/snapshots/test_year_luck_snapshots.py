"""회귀 스냅샷 (spec 13.7): 샘플 원국 10개의 2027년 풀이 (#1903)."""

import pytest
from snapshot_samples import SAMPLE_BIRTHS, to_plain
from syrupy.assertion import SnapshotAssertion

from myungli_engine.composers.year_luck import compose_year_luck

YEAR = 2027


@pytest.mark.parametrize("name", SAMPLE_BIRTHS)
def test_year_luck_regression(name: str, snapshot: SnapshotAssertion) -> None:
    assert to_plain(compose_year_luck(SAMPLE_BIRTHS[name], YEAR)) == snapshot
