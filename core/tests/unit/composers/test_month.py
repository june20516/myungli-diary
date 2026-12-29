from datetime import date

import pytest

from myungli_engine.calendar_core.birth import BirthInput, BirthMoment
from myungli_engine.chart import pillars
from myungli_engine.chart.shinsal import activated
from myungli_engine.composers import chart as chart_composer
from myungli_engine.composers.daily import compose_daily
from myungli_engine.composers.month import _luck_judgment, compose_month
from myungli_engine.composers.year_luck import compose_year_luck
from myungli_engine.domain.enums import CalendarType, Element, Gender, LuckLevel, NoticeCode, Shinsal
from myungli_engine.domain.errors import InvalidInputError, OutOfRangeError
from myungli_engine.grpc_api import mapping
from myungli_engine.rules.calendar_luck import LuckScore
from myungli_engine.rules.personal import element_role

SEOUL = "Asia/Seoul"


@pytest.fixture
def year_triple_birth() -> BirthInput:
    """원국 지지에 亥가 있고 卯와 未는 없다."""
    return BirthInput(CalendarType.SOLAR, False, date(1995, 6, 12), None, Gender.FEMALE, SEOUL, None)


def test_month_has_all_days(spring_birth: BirthInput) -> None:
    assert len(compose_month(spring_birth, 2026, 2, SEOUL).days) == 28
    assert len(compose_month(spring_birth, 2028, 2, SEOUL).days) == 29


def test_month_day_judgment_matches_luck(spring_birth: BirthInput) -> None:
    for day in compose_month(spring_birth, 2026, 10, SEOUL).days:
        assert day.judgment.message_key == f"calendar.{day.luck.level.name.lower()}"
        assert day.judgment.params["score"] == day.luck.score
        assert day.judgment.evidence[0].rule_id == "calendar/score"
        expected_detail = ",".join(f"{name}:{points:+d}" for name, points in day.luck.breakdown)
        assert day.judgment.evidence[0].detail["breakdown"] == expected_detail


def test_month_featured_tag_is_first_featured_or_none(spring_birth: BirthInput) -> None:
    days = compose_month(spring_birth, 2026, 10, SEOUL).days
    assert any(day.featured_tag is not None for day in days)
    for day in days:
        assert day.featured_tag is None or day.featured_tag.startswith("tag.")


def test_month_computes_chart_once(spring_birth: BirthInput, monkeypatch: pytest.MonkeyPatch) -> None:
    calls: list[BirthMoment] = []
    original = pillars.build_chart

    def counting_build_chart(moment: BirthMoment) -> pillars.Chart:
        calls.append(moment)
        return original(moment)

    monkeypatch.setattr(chart_composer, "build_chart", counting_build_chart)
    compose_month(spring_birth, 2026, 10, SEOUL)
    assert len(calls) == 1


def test_month_inherits_chart_notices(zi_hour_birth: BirthInput) -> None:
    view = compose_month(zi_hour_birth, 2026, 10, SEOUL)
    assert NoticeCode.ZI_HOUR_NEXT_DAY in {notice.code for notice in view.notices}


def test_month_out_of_range(spring_birth: BirthInput) -> None:
    with pytest.raises(OutOfRangeError):
        compose_month(spring_birth, 2100, 1, SEOUL)
    with pytest.raises(OutOfRangeError):
        compose_month(spring_birth, 1900, 1, SEOUL)


def test_month_invalid_inputs(spring_birth: BirthInput) -> None:
    with pytest.raises(InvalidInputError):
        compose_month(spring_birth, 2026, 13, SEOUL)
    with pytest.raises(InvalidInputError):
        compose_month(spring_birth, 2026, 10, "Mars/Olympus")


def test_very_good_day_uses_calendar_very_good_key() -> None:
    judgment = _luck_judgment(LuckScore(3, LuckLevel.VERY_GOOD, (("gwiin_day", 2), ("hap", 1))))
    assert judgment.message_key == "calendar.very_good"
    assert mapping.pb.LuckLevel.Value(mapping._name(mapping._PREFIX_LUCK_LEVEL, LuckLevel.VERY_GOOD)) == 4


def test_month_day_facts_match_daily_and_year(spring_birth: BirthInput) -> None:
    """날의 관계는 데일리와, 월건은 한 해 풀이의 달과 같다 (#1903). 2027년 7월에는 달이 한 번 바뀐다."""
    months = compose_year_luck(spring_birth, 2027).months
    days = compose_month(spring_birth, 2027, 7, SEOUL).days
    for day in days:
        assert day.relations == compose_daily(spring_birth, day.info.date, SEOUL).relations
        month = next(month for month in months if month.start <= day.info.date <= month.end)
        assert day.month_pillar == month.reading.pillar
    assert len({day.month_pillar for day in days}) == 2


def test_month_day_shinsal_includes_yangin_which_is_not_a_tag(spring_birth: BirthInput) -> None:
    natal = chart_composer.prepare_natal(spring_birth)
    yangin_branches = natal.shinsal_branches[Shinsal.YANGIN]
    days = compose_month(spring_birth, 2027, 7, SEOUL).days
    assert yangin_branches
    for day in days:
        assert day.shinsal == activated(natal.shinsal_branches, day.info.pillar.branch)
        assert (Shinsal.YANGIN in day.shinsal) == (day.info.pillar.branch in yangin_branches)
    assert any(Shinsal.YANGIN in day.shinsal for day in days)


def test_day_ten_gods_and_roles_match_the_same_pillar_in_year_luck(spring_birth: BirthInput) -> None:
    """같은 간지라면 날이든 달이든 십성과 역할이 같다 (AQ9)."""
    readings = {m.reading.pillar: m.reading for m in compose_year_luck(spring_birth, 2027).months}
    days = [day for month in range(1, 13) for day in compose_month(spring_birth, 2027, month, SEOUL).days]
    same_pillar_days = [day for day in days if day.info.pillar in readings]
    assert {day.info.pillar for day in same_pillar_days} == set(readings)
    for day in same_pillar_days:
        reading = readings[day.info.pillar]
        assert (day.stem.ten_god, day.stem.role) == (reading.stem.ten_god, reading.stem.role)
        assert (day.branch.ten_god, day.branch.role) == (reading.branch.ten_god, reading.branch.role)


def test_triple_hap_role_and_year_boundary(year_triple_birth: BirthInput) -> None:
    """원국의 亥 하나와 丁未년이 卯일에 木국을 이룬다. 입춘 전인 1월은 丙午년이라 이루지 않는다."""
    yongsin = chart_composer.prepare_natal(year_triple_birth).yongsin
    january = compose_month(year_triple_birth, 2027, 1, SEOUL).days
    march = compose_month(year_triple_birth, 2027, 3, SEOUL).days
    wood_in_march = [
        day.triple_hap for day in march if day.triple_hap and day.triple_hap.hap.element is Element.WOOD
    ]
    assert wood_in_march
    for triple in wood_in_march:
        assert triple.hap.with_year
        assert triple.role is element_role(Element.WOOD, yongsin)
    assert not any(day.triple_hap and day.triple_hap.hap.element is Element.WOOD for day in january)


def test_cheonsa_days_of_2027_are_the_same_for_everyone(
    spring_birth: BirthInput, zi_hour_birth: BirthInput
) -> None:
    def cheonsa_days(birth: BirthInput) -> list[str]:
        days = [day for month in range(1, 13) for day in compose_month(birth, 2027, month, SEOUL).days]
        return [day.info.date.isoformat() for day in days if day.is_cheonsa_day]

    assert cheonsa_days(spring_birth) == cheonsa_days(zi_hour_birth)
    assert 4 <= len(cheonsa_days(spring_birth)) <= 8
