"""한 해의 열두 달 경계 (#1903). 달은 날의 월건(정오 기준)이 바뀌는 날에 바뀐다."""

from datetime import date, timedelta

from myungli_engine.calendar_core.lunar_adapter import (
    day_month_branch,
    day_year_branch,
    month_pillar,
    year_months,
)
from myungli_engine.chart.luck_cycles import year_pillar
from myungli_engine.domain.enums import Branch

FIRST_YEAR = 1900
LAST_YEAR = 2098
ONE_DAY = timedelta(days=1)


def test_2027_month_pillars() -> None:
    pillars = [f"{month.pillar.stem.hanja}{month.pillar.branch.hanja}" for month in year_months(2027)]
    assert pillars == ["壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑"]


def test_2027_month_dates() -> None:
    months = year_months(2027)
    assert [month.start for month in months] == [
        date(2027, 2, 4),
        date(2027, 3, 6),
        date(2027, 4, 5),
        date(2027, 5, 6),
        date(2027, 6, 6),
        date(2027, 7, 8),
        date(2027, 8, 8),
        date(2027, 9, 8),
        date(2027, 10, 9),
        date(2027, 11, 8),
        date(2027, 12, 8),
        date(2028, 1, 6),
    ]
    assert months[-1].end == date(2028, 2, 4)


def test_every_year_is_gapless_and_matches_day_month_pillar() -> None:
    branches = list(Branch)
    expected_branches = [*branches[2:], *branches[:2]]  # 寅월부터 丑월까지
    previous_end = year_months(FIRST_YEAR)[0].start - ONE_DAY
    for year in range(FIRST_YEAR, LAST_YEAR + 1):
        months = year_months(year)
        assert [month.pillar.branch for month in months] == expected_branches, year
        for month in months:
            assert month.start == previous_end + ONE_DAY, year
            assert month_pillar(month.start) == month_pillar(month.end) == month.pillar, year
            previous_end = month.end


def test_day_month_branch_is_branch_of_month_pillar() -> None:
    for offset in range(366):
        day = date(2028, 1, 1) + timedelta(days=offset)
        assert day_month_branch(day) is month_pillar(day).branch


def test_day_year_branch_changes_with_the_first_month() -> None:
    """날의 해는 寅월 첫날에 바뀐다. 한 해 풀이의 범위와 같은 기준이다 (AQ9)."""
    for year in range(FIRST_YEAR, LAST_YEAR + 1):
        start = year_months(year)[0].start
        assert day_year_branch(start) is year_pillar(year).branch
        assert day_year_branch(start - ONE_DAY) is year_pillar(year - 1).branch
