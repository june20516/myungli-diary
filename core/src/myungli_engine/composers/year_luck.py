"""한 해와 열두 달의 풀이 (#1903). 어느 해든 같은 방법으로 낸다."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Final

from myungli_engine.calendar_core.birth import SUPPORTED_MAX_DATE, SUPPORTED_MIN_DATE, BirthInput
from myungli_engine.calendar_core.lunar_adapter import MonthSpan, hidden_stems, twelve_stage, year_months
from myungli_engine.chart.luck_cycles import LuckPeriod, build_luck_cycles, period_in_year, year_pillar
from myungli_engine.composers.chart import NatalContext, merge_notices, prepare_natal
from myungli_engine.domain.enums import LuckFlow, LuckSpan, TenGod, TwelveStage
from myungli_engine.domain.errors import InvalidInputError, OutOfRangeError
from myungli_engine.domain.models import Judgment, Notice, Pillar
from myungli_engine.domain.ten_gods import ten_god
from myungli_engine.rules import luck_messages
from myungli_engine.rules.luck_flow import luck_flow
from myungli_engine.rules.luck_group import GroupState, group_states
from myungli_engine.rules.luck_messages import Overlap
from myungli_engine.rules.personal import PersonalRole, element_role
from myungli_engine.rules.relations import Relation, find_relations

# 한 해는 다음 해 2월 초에 끝나므로 마지막 해는 지원 범위의 앞 해다
FIRST_YEAR: Final = SUPPORTED_MIN_DATE.year
LAST_YEAR: Final = SUPPORTED_MAX_DATE.year - 1


@dataclass(frozen=True, slots=True)
class LuckTenGod:
    ten_god: TenGod
    role: PersonalRole
    judgment: Judgment


@dataclass(frozen=True, slots=True)
class LuckGroup:
    state: GroupState
    role: PersonalRole
    judgment: Judgment


@dataclass(frozen=True, slots=True)
class LuckReading:
    """해나 달의 간지 하나를 원국에 견준 풀이."""

    pillar: Pillar
    stem: LuckTenGod
    branch: LuckTenGod
    twelve_stage: TwelveStage
    twelve_stage_judgment: Judgment
    relations: tuple[Relation, ...]
    groups: tuple[LuckGroup, ...]
    flow: LuckFlow
    flow_judgment: Judgment


@dataclass(frozen=True, slots=True)
class MonthLuck:
    start: date
    end: date
    reading: LuckReading
    daeun_overlap: Overlap | None
    year_overlap: Overlap | None


@dataclass(frozen=True, slots=True)
class YearLuckView:
    """end는 포함한다. daeun은 그해에 머무는 대운이고, 없으면 None이다."""

    year: int
    start: date
    end: date
    reading: LuckReading
    daeun: LuckPeriod | None
    daeun_overlap: Overlap | None
    months: tuple[MonthLuck, ...]
    notices: tuple[Notice, ...]
    is_cheoneul_gwiin_year: bool  # 해의 지지가 일간의 천을귀인인지


def compose_year_luck(birth: BirthInput, year: int) -> YearLuckView:
    if not FIRST_YEAR <= year <= LAST_YEAR:
        raise OutOfRangeError(f"지원 범위({FIRST_YEAR} ~ {LAST_YEAR}) 밖의 해입니다: {year}")
    if birth.gender is None:  # 대운 순행·역행이 성별로 갈린다
        raise InvalidInputError("birth.gender가 없습니다.")
    natal = prepare_natal(birth)
    spans = year_months(year)
    start, end = spans[0].start, spans[-1].end
    pillar = year_pillar(year)
    cycles = build_luck_cycles(natal.moment, birth.gender, natal.chart.pillars, start)
    daeun = period_in_year(cycles.periods, year)
    return YearLuckView(
        year=year,
        start=start,
        end=end,
        reading=_reading(natal, pillar, LuckSpan.YEAR),
        daeun=daeun,
        daeun_overlap=_daeun_overlap(daeun, LuckSpan.YEAR, pillar),
        months=tuple(_month(natal, span, pillar, daeun) for span in spans),
        notices=merge_notices(natal.chart.notices, cycles.notices),
        is_cheoneul_gwiin_year=pillar.branch in natal.gwiin,
    )


def _month(natal: NatalContext, span: MonthSpan, year: Pillar, daeun: LuckPeriod | None) -> MonthLuck:
    return MonthLuck(
        start=span.start,
        end=span.end,
        reading=_reading(natal, span.pillar, LuckSpan.MONTH),
        daeun_overlap=_daeun_overlap(daeun, LuckSpan.MONTH, span.pillar),
        year_overlap=luck_messages.overlap(LuckSpan.YEAR, year, LuckSpan.MONTH, span.pillar),
    )


def _daeun_overlap(daeun: LuckPeriod | None, span: LuckSpan, pillar: Pillar) -> Overlap | None:
    if daeun is None:
        return None
    return luck_messages.overlap(LuckSpan.DAEUN, daeun.pillar, span, pillar)


def _reading(natal: NatalContext, pillar: Pillar, span: LuckSpan) -> LuckReading:
    pillars, yongsin = natal.chart.pillars, natal.yongsin
    day_stem = pillars.day.stem
    stem_element, branch_element = pillar.stem.element, pillar.branch.element
    stem_role, branch_role = element_role(stem_element, yongsin), element_role(branch_element, yongsin)
    stem_god = ten_god(day_stem, pillar.stem)
    branch_god = ten_god(day_stem, hidden_stems(pillar.branch)[0])
    stage = twelve_stage(day_stem, pillar.branch)
    flow = luck_flow(stem_role, branch_role)
    return LuckReading(
        pillar=pillar,
        stem=LuckTenGod(
            stem_god,
            stem_role,
            luck_messages.ten_god_judgment(stem_god, span, "STEM", stem_element, yongsin),
        ),
        branch=LuckTenGod(
            branch_god,
            branch_role,
            luck_messages.ten_god_judgment(branch_god, span, "BRANCH", branch_element, yongsin),
        ),
        twelve_stage=stage,
        twelve_stage_judgment=luck_messages.twelve_stage_judgment(stage, span, branch_element, yongsin),
        relations=find_relations(pillars, pillar),
        groups=tuple(
            LuckGroup(
                state,
                element_role(state.element, yongsin),
                luck_messages.group_judgment(state, span, yongsin),
            )
            for state in group_states(pillars, pillar, span)
        ),
        flow=flow,
        flow_judgment=luck_messages.flow_judgment(flow, span, stem_role, branch_role, yongsin),
    )
