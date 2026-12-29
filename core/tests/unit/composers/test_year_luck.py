"""한 해와 열두 달의 풀이 (#1903)."""

from collections.abc import Iterator
from dataclasses import replace
from datetime import date, time, timedelta

import pytest

from myungli_engine.calendar_core.birth import BirthInput
from myungli_engine.chart.positions import Position
from myungli_engine.composers.chart import compose_chart, prepare_natal
from myungli_engine.composers.year_luck import LuckReading, YearLuckView, compose_year_luck
from myungli_engine.domain.enums import (
    CalendarType,
    Gender,
    LuckFlow,
    NoticeCode,
    OverlapKind,
    TenGod,
    TenGodGroup,
)
from myungli_engine.domain.errors import InvalidInputError, OutOfRangeError
from myungli_engine.rules.personal import PersonalRole
from myungli_engine.rules.relations import RelationKind, find_relations

HOUR_POSITIONS = {Position.HOUR_STEM, Position.HOUR_BRANCH}


@pytest.fixture
def daeun_change_birth() -> BirthInput:
    """2025년에 丁未 대운이 시작해 2027 丁未년과 겹친다. 원국 丁丑 甲辰 甲申 辛未."""
    return BirthInput(
        CalendarType.SOLAR, False, date(1997, 4, 12), time(14, 30), Gender.FEMALE, "Asia/Seoul", None
    )


def _hanja(reading: LuckReading) -> str:
    return f"{reading.pillar.stem.hanja}{reading.pillar.branch.hanja}"


def _readings(view: YearLuckView) -> Iterator[LuckReading]:
    yield view.reading
    yield from (month.reading for month in view.months)


def _assert_no_daeun(view: YearLuckView) -> None:
    assert view.daeun is None
    assert view.daeun_overlap is None
    assert all(month.daeun_overlap is None for month in view.months)


def test_year_reading(daeun_change_birth: BirthInput) -> None:
    view = compose_year_luck(daeun_change_birth, 2027)
    assert (view.year, view.start, view.end) == (2027, date(2027, 2, 4), date(2028, 2, 4))
    assert _hanja(view.reading) == "丁未"
    assert view.reading.stem.ten_god is TenGod.SANGGWAN
    assert view.reading.branch.ten_god is TenGod.JEONGJAE
    assert any(
        relation.kind is RelationKind.CHUNG and relation.natal_position is Position.YEAR_BRANCH
        for relation in view.reading.relations
    )


def test_roles_follow_each_letter_element(daeun_change_birth: BirthInput) -> None:
    """용신 水, 희신 金, 기신 土인 사람. 丁(火)은 그 밖, 未(土)는 기신이다."""
    reading = compose_year_luck(daeun_change_birth, 2027).reading
    assert reading.stem.role is PersonalRole.NEUTRAL
    assert reading.branch.role is PersonalRole.GISIN
    assert reading.twelve_stage_judgment.params["role"] == "GISIN"
    assert reading.flow is LuckFlow.CAUTION
    # 비겁 木, 식상 火, 재성 土, 관성 金, 인성 水
    assert [group.role.name for group in reading.groups] == ["NEUTRAL", "NEUTRAL", "GISIN", "HUISIN", "YONGSIN"]


def test_overlapping_daeun_year_and_month(daeun_change_birth: BirthInput) -> None:
    view = compose_year_luck(daeun_change_birth, 2027)
    assert view.daeun is not None and view.daeun.start_year == 2025
    assert view.daeun_overlap is not None and view.daeun_overlap.kind is OverlapKind.PILLAR
    jeongmi_month = next(month for month in view.months if _hanja(month.reading) == "丁未")
    assert jeongmi_month.year_overlap is not None
    assert jeongmi_month.year_overlap.kind is OverlapKind.PILLAR
    assert jeongmi_month.daeun_overlap is not None
    assert jeongmi_month.daeun_overlap.kind is OverlapKind.PILLAR


def test_twelve_gapless_months_with_five_groups(daeun_change_birth: BirthInput) -> None:
    view = compose_year_luck(daeun_change_birth, 2027)
    assert len(view.months) == 12
    assert view.months[0].start == view.start
    assert view.months[-1].end == view.end
    for month, next_month in zip(view.months, view.months[1:], strict=False):
        assert next_month.start == month.end + timedelta(days=1)
    for reading in _readings(view):
        assert [group.state.group for group in reading.groups] == list(TenGodGroup)


def test_january_belongs_to_previous_year(daeun_change_birth: BirthInput) -> None:
    """대운이 바뀌는 해의 앞 해. 다음 해 1월도 앞 해의 연주와 대운을 쓴다."""
    view = compose_year_luck(daeun_change_birth, 2024)
    last_month = view.months[-1]
    assert last_month.start <= date(2025, 1, 15) <= last_month.end
    assert _hanja(view.reading) == "甲辰"
    assert view.daeun is not None and view.daeun.start_year == 2015


def test_relations_include_suppressed_ones(winter_birth: BirthInput) -> None:
    natal = prepare_natal(winter_birth).chart.pillars
    readings = list(_readings(compose_year_luck(winter_birth, 2027)))
    for reading in readings:
        assert reading.relations == find_relations(natal, reading.pillar)
    assert any(relation.suppressed_by for reading in readings for relation in reading.relations)


def test_unknown_time(unknown_time_birth: BirthInput) -> None:
    view = compose_year_luck(unknown_time_birth, 2027)
    codes = {notice.code for notice in view.notices}
    assert {NoticeCode.TIME_UNKNOWN, NoticeCode.DAYUN_START_APPROXIMATE} <= codes
    positions = {relation.natal_position for reading in _readings(view) for relation in reading.relations}
    assert positions and not positions & HOUR_POSITIONS


def test_no_daeun_before_first_and_after_last(spring_birth: BirthInput) -> None:
    periods = compose_chart(spring_birth, date(2026, 1, 1)).luck.periods
    _assert_no_daeun(compose_year_luck(spring_birth, periods[0].start_year - 1))
    _assert_no_daeun(compose_year_luck(spring_birth, periods[-1].start_year + 10))
    assert compose_year_luck(spring_birth, periods[0].start_year).daeun == periods[0]
    assert compose_year_luck(spring_birth, periods[-1].start_year + 9).daeun == periods[-1]


def test_year_before_birth(spring_birth: BirthInput) -> None:
    view = compose_year_luck(spring_birth, 1950)
    _assert_no_daeun(view)
    assert len(view.months) == 12


@pytest.mark.parametrize("year", [1900, 2098])
def test_first_and_last_supported_year(spring_birth: BirthInput, year: int) -> None:
    assert len(compose_year_luck(spring_birth, year).months) == 12


@pytest.mark.parametrize("year", [-1, 1899, 2099, 99999])
def test_out_of_range_year(spring_birth: BirthInput, year: int) -> None:
    with pytest.raises(OutOfRangeError):
        compose_year_luck(spring_birth, year)


def test_gender_is_required(spring_birth: BirthInput) -> None:
    with pytest.raises(InvalidInputError):
        compose_year_luck(replace(spring_birth, gender=None), 2027)


@pytest.mark.parametrize(("year", "expected"), [(2021, True), (2026, False), (2027, True)])
def test_cheoneul_gwiin_year(daeun_change_birth: BirthInput, year: int, expected: bool) -> None:
    """일간 甲의 천을귀인은 丑과 未다. 2021 辛丑, 2026 丙午, 2027 丁未."""
    assert compose_year_luck(daeun_change_birth, year).is_cheoneul_gwiin_year is expected
