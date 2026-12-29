"""십성 묶음이 해와 달에 힘을 받는 수준 (#1903, spec 5절)."""

from collections.abc import Callable
from itertools import product

import pytest

from myungli_engine.domain.elements import controlled_by, controls, generated_by, generates
from myungli_engine.domain.enums import (
    Branch,
    Element,
    GroupLevel,
    LuckSpan,
    SeasonalState,
    Stem,
    TenGodGroup,
)
from myungli_engine.domain.models import FourPillars, Pillar
from myungli_engine.rules.luck_group import GroupState, group_states, seasonal_state

PillarOf = Callable[[str], Pillar]

ELEMENTS = {
    "木": Element.WOOD,
    "火": Element.FIRE,
    "土": Element.EARTH,
    "金": Element.METAL,
    "水": Element.WATER,
}
# 『三命通會』 「論五行旺相休囚死」 문장 그대로: 때의 오행 → 旺, 相, 休, 囚, 死
SEASONS = {"木": "木火水金土", "火": "火土木水金", "土": "土金火木水", "金": "金水土火木", "水": "水木金土火"}

SUPPORTED, NEUTRAL, SUPPRESSED = GroupLevel


def _natal(pillar_of: PillarOf, year: str, month: str, day: str, hour: str | None) -> FourPillars:
    return FourPillars(
        pillar_of(year), pillar_of(month), pillar_of(day), None if hour is None else pillar_of(hour)
    )


def _levels(states: tuple[GroupState, ...]) -> list[GroupLevel]:
    return [state.level for state in states]


def _by_group(states: tuple[GroupState, ...]) -> dict[TenGodGroup, GroupState]:
    return {state.group: state for state in states}


@pytest.mark.parametrize("ruling", SEASONS)
def test_seasonal_state_follows_source(ruling: str) -> None:
    for element, expected in zip(SEASONS[ruling], SeasonalState, strict=True):
        assert seasonal_state(ELEMENTS[element], ELEMENTS[ruling]) is expected


def test_gap_day_in_jeongmi_year_with_wealth_in_natal(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "丁丑", "甲辰", "甲申", "辛未")
    states = group_states(natal, pillar_of("丁未"), LuckSpan.YEAR)
    assert [state.group for state in states] == list(TenGodGroup)
    assert _levels(states) == [SUPPRESSED, SUPPORTED, SUPPORTED, NEUTRAL, SUPPRESSED]


def test_group_state_keeps_reasons(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "丁丑", "甲辰", "甲申", "辛未")
    wealth = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.YEAR))[TenGodGroup.JAESEONG]
    assert wealth == GroupState(
        group=TenGodGroup.JAESEONG,
        element=Element.EARTH,
        level=SUPPORTED,
        stem_state=SeasonalState.SANG,
        branch_state=SeasonalState.WANG,
        natal_count=3,
        lowered_by_natal_absence=False,
    )


def test_group_absent_from_natal_is_lowered_to_neutral(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "甲子", "丙寅", "甲子", None)  # 土 없음
    wealth = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.YEAR))[TenGodGroup.JAESEONG]
    assert wealth.natal_count == 0
    assert wealth.level is NEUTRAL
    assert wealth.lowered_by_natal_absence


def test_year_stem_itself_supports_absent_group(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "甲子", "乙亥", "甲子", None)  # 火 없음
    output = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.YEAR))[TenGodGroup.SIKSANG]
    assert output.natal_count == 0
    assert output.level is SUPPORTED


def test_month_branch_itself_supports_absent_group(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "甲子", "丙寅", "甲子", None)  # 土 없음
    wealth = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.MONTH))[TenGodGroup.JAESEONG]
    assert wealth.level is SUPPORTED


def test_month_stem_does_not_support_absent_group(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "甲子", "乙亥", "甲子", None)  # 火 없음
    output = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.MONTH))[TenGodGroup.SIKSANG]
    assert output.level is NEUTRAL


def test_absent_group_can_be_neutral_for_another_reason(pillar_of: PillarOf) -> None:
    """丁未의 관성(金)은 천간 火에 눌리고 지지 土에 받아 보통이다. 원국에 없어서 낮춘 것이 아니다."""
    natal = _natal(pillar_of, "甲子", "丙寅", "甲子", None)  # 金 없음
    officer = _by_group(group_states(natal, pillar_of("丁未"), LuckSpan.YEAR))[TenGodGroup.GWANSEONG]
    assert officer.natal_count == 0
    assert officer.level is NEUTRAL
    assert not officer.lowered_by_natal_absence


def test_daeun_span_is_rejected(pillar_of: PillarOf) -> None:
    natal = _natal(pillar_of, "甲子", "丙寅", "甲子", None)
    with pytest.raises(ValueError, match="DAEUN"):
        group_states(natal, pillar_of("丁未"), LuckSpan.DAEUN)


def test_group_element_for_every_day_stem(pillar_of: PillarOf) -> None:
    for day_stem in Stem:
        natal = FourPillars(pillar_of("甲子"), pillar_of("丙寅"), Pillar(day_stem, Branch.JA), None)
        own = day_stem.element
        elements = [state.element for state in group_states(natal, pillar_of("丁未"), LuckSpan.YEAR)]
        assert elements == [own, generates(own), controls(own), controlled_by(own), generated_by(own)]


# 천간과 지지에서 본 자리(旺相休囚死) → 수준. 행은 천간, 열은 지지다 (+ 받음, 0 보통, - 눌림)
LEVEL_TABLE = {
    "WANG": "+++00",
    "SANG": "+++00",
    "HYU": "++0--",
    "SU": "00---",
    "SA": "00---",
}
LEVEL_SIGNS = {"+": SUPPORTED, "0": NEUTRAL, "-": SUPPRESSED}
FIVE_BRANCHES = "寅午辰申子"  # 木火土金水


@pytest.mark.parametrize("span", [LuckSpan.YEAR, LuckSpan.MONTH])
@pytest.mark.parametrize("has_all_groups", [True, False])
def test_every_combination_matches_table(pillar_of: PillarOf, span: LuckSpan, has_all_groups: bool) -> None:
    """일간 10 x 천간 10 x 지지 5 x 원국 유무. 원국에 없으면 받음은 자기 글자일 때만 남는다."""
    others = ("甲寅", "戊午", "壬子") if has_all_groups else ("甲寅", "甲寅", "甲寅")
    year, month, hour = (pillar_of(text) for text in others)
    day_branch = pillar_of("庚申" if has_all_groups else "甲寅").branch
    states_order = list(SeasonalState)
    for day_stem, stem, branch_text in product(Stem, Stem, FIVE_BRANCHES):
        natal = FourPillars(year, month, Pillar(day_stem, day_branch), hour)
        pillar = Pillar(stem, Branch.from_hanja(branch_text))
        own_letter = stem.element if span is LuckSpan.YEAR else pillar.branch.element
        for state in group_states(natal, pillar, span):
            row = LEVEL_TABLE[state.stem_state.name]
            expected = LEVEL_SIGNS[row[states_order.index(state.branch_state)]]
            lowered = expected is SUPPORTED and state.natal_count == 0 and state.element is not own_letter
            assert state.level is (NEUTRAL if lowered else expected)
            assert state.lowered_by_natal_absence is lowered
            assert (state.natal_count > 0) or not has_all_groups
