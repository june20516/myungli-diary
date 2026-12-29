"""두 운(대운, 해, 달)의 간지가 겹치는 모양 (#1903, spec 7절). 길흉은 붙이지 않는다."""

from __future__ import annotations

from myungli_engine.domain.enums import OverlapKind
from myungli_engine.domain.models import Pillar


def overlap_kind(first: Pillar, second: Pillar) -> OverlapKind | None:
    if first == second:
        return OverlapKind.PILLAR
    if first.stem is second.stem:
        return OverlapKind.STEM
    if first.branch is second.branch:
        return OverlapKind.BRANCH
    return None
