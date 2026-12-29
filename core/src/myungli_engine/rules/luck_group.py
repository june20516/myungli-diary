"""십성 묶음이 해와 달에 힘을 받는 수준 (#1903, spec 5절).

* 때의 오행에서 본 자리: 『三命通會』 「論五行旺相休囚死」
* 천간과 지지를 함께 봄: 『滴天髓』 「歲運論」 "太歲…故重天干，未嘗無地支"
* 원국에 있는지: 『三命通會』 「論大運」 "原有財行財運發財"
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Final

from myungli_engine.domain.elements import controlled_by, controls, generated_by, generates, relation_to
from myungli_engine.domain.enums import (
    Element,
    ElementRelation,
    GroupLevel,
    LuckSpan,
    SeasonalState,
    TenGodGroup,
)
from myungli_engine.domain.models import FourPillars, Pillar
from myungli_engine.rules.group_count import natal_group_count
from myungli_engine.rules.luck_flow import agreed_direction

# 때의 오행에서 본 관계 → 旺相休囚死
_STATES: Final[Mapping[ElementRelation, SeasonalState]] = {
    ElementRelation.SAME: SeasonalState.WANG,
    ElementRelation.JA: SeasonalState.SANG,
    ElementRelation.MO: SeasonalState.HYU,
    ElementRelation.GWI: SeasonalState.SU,
    ElementRelation.CHEO: SeasonalState.SA,
}
_STATE_DIRECTIONS: Final[Mapping[SeasonalState, int]] = {
    SeasonalState.WANG: 1,
    SeasonalState.SANG: 1,
    SeasonalState.HYU: 0,
    SeasonalState.SU: -1,
    SeasonalState.SA: -1,
}
_LEVELS: Final[Mapping[int, GroupLevel]] = {
    1: GroupLevel.SUPPORTED,
    0: GroupLevel.NEUTRAL,
    -1: GroupLevel.SUPPRESSED,
}


@dataclass(frozen=True, slots=True)
class GroupState:
    """묶음 하나의 수준과, 그 수준이 나온 사실(천간과 지지에서 본 자리, 원국 개수).

    natal_count가 0인 보통이 모두 원국에 없어서 나온 것은 아니다. 그 이유는 lowered_by_natal_absence로만 가른다.
    """

    group: TenGodGroup
    element: Element
    level: GroupLevel
    stem_state: SeasonalState
    branch_state: SeasonalState
    natal_count: int
    lowered_by_natal_absence: bool  # 받음인데 원국에 없어 보통으로 낮췄는지


def seasonal_state(element: Element, ruling: Element) -> SeasonalState:
    """때를 맡은 오행(ruling)에서 본 element의 자리."""
    return _STATES[relation_to(ruling, element)]


def group_states(natal: FourPillars, pillar: Pillar, span: LuckSpan) -> tuple[GroupState, ...]:
    """비겁, 식상, 재성, 관성, 인성 순서로 다섯."""
    own_letter = _own_letter(pillar, span)
    return tuple(
        _group_state(group, element, pillar, own_letter, natal_group_count(natal, group))
        for group, element in _group_elements(natal.day.stem.element).items()
    )


def _group_elements(day_element: Element) -> Mapping[TenGodGroup, Element]:
    return {
        TenGodGroup.BIGYEOP: day_element,
        TenGodGroup.SIKSANG: generates(day_element),
        TenGodGroup.JAESEONG: controls(day_element),
        TenGodGroup.GWANSEONG: controlled_by(day_element),
        TenGodGroup.INSEONG: generated_by(day_element),
    }


def _own_letter(pillar: Pillar, span: LuckSpan) -> Element:
    """원국에 없는 묶음도 힘을 받게 하는 글자의 오행. 해는 천간, 달은 월지(월령)다."""
    if span is LuckSpan.YEAR:
        return pillar.stem.element
    if span is LuckSpan.MONTH:
        return pillar.branch.element
    raise ValueError(f"십성 묶음의 수준은 해와 달에만 냅니다: {span.name}")


def _group_state(
    group: TenGodGroup, element: Element, pillar: Pillar, own_letter: Element, natal_count: int
) -> GroupState:
    stem_state = seasonal_state(element, pillar.stem.element)
    branch_state = seasonal_state(element, pillar.branch.element)
    level = _LEVELS[agreed_direction(_STATE_DIRECTIONS[stem_state], _STATE_DIRECTIONS[branch_state])]
    is_missing = natal_count == 0 and element is not own_letter
    is_lowered = level is GroupLevel.SUPPORTED and is_missing
    if is_lowered:
        level = GroupLevel.NEUTRAL
    return GroupState(group, element, level, stem_state, branch_state, natal_count, is_lowered)
