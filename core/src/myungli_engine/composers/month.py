"""월간 캘린더 view: 날짜별 일진 x 원국 길흉 (spec 8)."""

from __future__ import annotations

import calendar
from dataclasses import dataclass
from datetime import date

from myungli_engine.calendar_core import lunar_adapter
from myungli_engine.calendar_core.birth import BirthInput, validate_civil_date
from myungli_engine.calendar_core.lunar_adapter import DayInfo, hidden_stems
from myungli_engine.calendar_core.time_basis import load_zone
from myungli_engine.chart.shinsal import activated
from myungli_engine.composers.chart import NatalContext, merge_notices, prepare_natal
from myungli_engine.constants.message_keys import require
from myungli_engine.domain.enums import DayKind, DayVirtue, Element, Shinsal, Stem, TenGod
from myungli_engine.domain.errors import InvalidInputError, OutOfRangeError
from myungli_engine.domain.models import Evidence, Judgment, Notice, Pillar
from myungli_engine.domain.ten_gods import ten_god
from myungli_engine.rules.calendar_luck import LuckScore, score_day
from myungli_engine.rules.day_kind import classify_day
from myungli_engine.rules.day_virtue import day_virtues, is_cheonsa_day
from myungli_engine.rules.personal import PersonalRole, element_role
from myungli_engine.rules.relations import Relation, find_relations
from myungli_engine.rules.tags import NO_SOURCE, select_tags
from myungli_engine.rules.triple_hap import TripleHap, complete_triple_hap

FIRST_MONTH = 1
LAST_MONTH = 12


@dataclass(frozen=True, slots=True)
class DayTenGod:
    ten_god: TenGod
    role: PersonalRole


@dataclass(frozen=True, slots=True)
class DayTripleHap:
    hap: TripleHap
    role: PersonalRole


@dataclass(frozen=True, slots=True)
class MonthDay:
    info: DayInfo
    kind: DayKind
    luck: LuckScore
    featured_tag: str | None
    judgment: Judgment
    day_virtues: tuple[DayVirtue, ...]  # 택일 덕일(D124 ⑤). 달력 점수에는 넣지 않는다(D124 ⑥)
    month_pillar: Pillar
    relations: tuple[Relation, ...]
    shinsal: tuple[Shinsal, ...]  # 그날 드는 신살. 태그가 아닌 양인도 든다(#1903)
    stem: DayTenGod
    branch: DayTenGod  # 지지 정기 기준
    triple_hap: DayTripleHap | None
    is_cheonsa_day: bool


@dataclass(frozen=True, slots=True)
class MonthView:
    days: tuple[MonthDay, ...]
    notices: tuple[Notice, ...]


def compose_month(birth: BirthInput, year: int, month: int, current_timezone: str) -> MonthView:
    _validate_month(year, month)
    load_zone(current_timezone)
    natal = prepare_natal(birth)
    days = tuple(_month_day(info, natal) for info in lunar_adapter.month_days(year, month, current_timezone))
    return MonthView(days=days, notices=merge_notices(natal.chart.notices))


def _validate_month(year: int, month: int) -> None:
    if not FIRST_MONTH <= month <= LAST_MONTH:
        raise InvalidInputError(f"월이 잘못되었습니다: {month}")
    try:
        first_day = date(year, month, 1)
        last_day = date(year, month, calendar.monthrange(year, month)[1])
    except ValueError as error:
        raise OutOfRangeError(f"지원 범위 밖의 연도입니다: {year}") from error
    validate_civil_date(first_day)
    validate_civil_date(last_day)


def _month_day(info: DayInfo, natal: NatalContext) -> MonthDay:
    natal_pillars = natal.chart.pillars
    kind = classify_day(info.pillar, natal.yongsin, natal.gwiin)
    relations = find_relations(natal_pillars, info.pillar)
    luck = score_day(kind, relations)
    shinsal = activated(natal.shinsal_branches, info.pillar.branch)
    month_pillar = lunar_adapter.month_pillar(info.date)
    tags = select_tags(
        natal_pillars,
        info.pillar,
        relations,
        shinsal,
        kind,
        yongsin_ref=natal.yongsin.evidence[0].source_ref,
    )
    return MonthDay(
        info=info,
        kind=kind,
        luck=luck,
        featured_tag=tags.featured[0] if tags.featured else None,
        judgment=_luck_judgment(luck),
        day_virtues=day_virtues(month_pillar.branch, info.pillar),
        month_pillar=month_pillar,
        relations=relations,
        shinsal=shinsal,
        stem=_ten_god(natal, info.pillar.stem, info.pillar.stem.element),
        branch=_ten_god(natal, hidden_stems(info.pillar.branch)[0], info.pillar.branch.element),
        triple_hap=_triple_hap(natal, info),
        is_cheonsa_day=is_cheonsa_day(month_pillar.branch, info.pillar),
    )


def _ten_god(natal: NatalContext, stem: Stem, element: Element) -> DayTenGod:
    return DayTenGod(ten_god(natal.chart.pillars.day.stem, stem), element_role(element, natal.yongsin))


def _triple_hap(natal: NatalContext, info: DayInfo) -> DayTripleHap | None:
    hap = complete_triple_hap(
        natal.chart.pillars, lunar_adapter.day_year_branch(info.date), info.pillar.branch
    )
    if hap is None:
        return None
    return DayTripleHap(hap, element_role(hap.element, natal.yongsin))


def _luck_judgment(luck: LuckScore) -> Judgment:
    breakdown = ",".join(f"{name}:{points:+d}" for name, points in luck.breakdown)
    evidence = Evidence(
        rule_id="calendar/score",
        source_ref=NO_SOURCE,  # 원전 개념(날의 성격, 합충형)의 점수 합이라 원전 조목 하나로 대지 않는다(#998, D121)
        detail={"breakdown": breakdown, "score": str(luck.score)},
    )
    params = {"score": luck.score}
    return Judgment(
        message_key=require(f"calendar.{luck.level.name.lower()}", params),
        params=params,
        evidence=(evidence,),
    )
