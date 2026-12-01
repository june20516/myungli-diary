"""web 만세력 계산 모듈을 대조할 엔진 정답 사례를 만든다 (#1413).

결과: core/manseryeok_cases.json (web이 읽어 manseryeok 결과와 대조)
기준 설명: core/docs/manseryeok-cases.md

표본은 고정 seed로 뽑으므로 엔진이 같으면 결과도 같다. 엔진 계산이 바뀌면
tests/unit/test_manseryeok_cases.py가 실패하고, 이 스크립트로 다시 뽑는다.

core 디렉터리에서 실행한다.
    uv run python tools/manseryeok_cases.py
"""

from __future__ import annotations

import json
import random
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from myungli_engine.calendar_core import korean_lunar, lunar_adapter
from myungli_engine.calendar_core.birth import BirthInput, LunarDate
from myungli_engine.chart.luck_cycles import year_pillar
from myungli_engine.composers.chart import prepare_natal
from myungli_engine.domain.enums import Branch, CalendarType, Element, Stem, TenGod
from myungli_engine.domain.errors import InvalidInputError
from myungli_engine.domain.models import Pillar
from myungli_engine.domain.ten_gods import ten_god
from myungli_engine.rules.strength import (
    BRANCH_WEIGHT,
    MONTH_BRANCH_WEIGHT,
    STEM_WEIGHT,
    hidden_stem_ratios,
)

CORE_DIR = Path(__file__).resolve().parents[1]
OUT = CORE_DIR / "manseryeok_cases.json"

SEED = 1413
TIMEZONE = "Asia/Seoul"
ZONE = ZoneInfo(TIMEZONE)
FIRST_BIRTH_YEAR = 1940
LAST_BIRTH_YEAR = 2010
WEIGHT_DIGITS = 6

RANDOM_SOLAR_COUNT = 250
RANDOM_JIE_COUNT = 30
TIME_UNKNOWN_RANDOM_COUNT = 25
TIME_UNKNOWN_IPCHUN_STEP = 5  # 입춘일 시각 모름: 이 간격의 해마다 한 건
LUNAR_RANDOM_COUNT = 50
LEAP_MONTH_COUNT = 25
JIE_OFFSET = timedelta(minutes=5)

# 자시 앞뒤. 서울 법정 시각이 UTC+9, UTC+8:30, 서머타임인 시기를 고루 넣는다.
ZI_HOUR_DATES = (
    date(1950, 1, 15),  # UTC+9
    date(1958, 1, 15),  # UTC+8:30
    date(1958, 7, 15),  # UTC+8:30 서머타임(UTC+9:30)
    date(1987, 7, 15),  # UTC+9 서머타임(UTC+10)
    date(1995, 1, 15),  # UTC+9
    date(2005, 7, 15),  # UTC+9
)
ZI_HOUR_TIMES = ("22:59", "23:00", "23:29", "23:30", "23:59", "00:00", "00:29", "00:30", "01:29", "01:30")

# 서머타임 시작(건너뛴 시각)과 끝(두 번 있는 시각).
DST_CASES = (
    ("1987-05-10", "02:30"),
    ("1987-10-11", "02:30"),
    ("1988-05-08", "02:30"),
    ("1988-10-09", "02:30"),
)

SEUN_YEARS = range(2020, 2041)
DAY_PILLAR_RANDOM_COUNT = 40
DAY_PILLAR_YEARS = (2025, 2026, 2027)  # 이 해들의 12절 입절일을 일진 표본에 넣는다
DAY_PILLAR_ANCHORS = (date(2000, 1, 1),)  # 널리 알려진 값(戊午일)으로 대조 기준을 맞춰 볼 날

TEN_GOD_KOREAN = {
    TenGod.BIGYEON: "비견",
    TenGod.GEOPJAE: "겁재",
    TenGod.SIKSIN: "식신",
    TenGod.SANGGWAN: "상관",
    TenGod.PYEONJAE: "편재",
    TenGod.JEONGJAE: "정재",
    TenGod.PYEONGWAN: "편관",
    TenGod.JEONGGWAN: "정관",
    TenGod.PYEONIN: "편인",
    TenGod.JEONGIN: "정인",
}


@dataclass(frozen=True)
class Sample:
    case_id: str
    category: str
    calendar: CalendarType
    birth_date: date | LunarDate
    birth_time: time | None
    is_leap_month: bool = False
    note: str | None = None


# --- 표본 ---


def birth_samples(rng: random.Random) -> list[Sample]:
    groups = (
        random_solar_samples(rng),
        ipchun_samples(),
        jie_samples(rng),
        zi_hour_samples(),
        dst_samples(),
        time_unknown_samples(rng),
        lunar_samples(rng),
        leap_month_samples(rng),
    )
    return [sample for group in groups for sample in group]


def random_solar_samples(rng: random.Random) -> Iterator[Sample]:
    for index in range(RANDOM_SOLAR_COUNT):
        moment = _random_local_minute(rng)
        yield Sample(f"random-{index + 1:03d}", "random", CalendarType.SOLAR, moment.date(), moment.time())


def ipchun_samples() -> Iterator[Sample]:
    """해마다 입춘 입절 5분 전과 5분 뒤."""
    for year in range(FIRST_BIRTH_YEAR, LAST_BIRTH_YEAR + 1):
        ipchun = _ipchun_local(year)
        yield from _around_jie(f"ipchun-{year}", "ipchun_boundary", ipchun, "입춘")


def jie_samples(rng: random.Random) -> Iterator[Sample]:
    """입춘이 아닌 12절(월주가 바뀌는 절기) 앞뒤. 해와 절기를 무작위로 고른다."""
    for index in range(RANDOM_JIE_COUNT):
        year = rng.randint(FIRST_BIRTH_YEAR, LAST_BIRTH_YEAR)
        month = rng.choice([m for m in range(1, 13) if m != 2])  # 2월 절기는 입춘
        jie_utc = lunar_adapter.jie_times_around(datetime(year, month, 1, tzinfo=UTC))[1]
        yield from _around_jie(f"jie-{index + 1:02d}", "jie_boundary", jie_utc.astimezone(ZONE), "절입")


def zi_hour_samples() -> Iterator[Sample]:
    for birth_date in ZI_HOUR_DATES:
        for clock in ZI_HOUR_TIMES:
            case_id = f"zi-{birth_date.isoformat()}-{clock.replace(':', '')}"
            yield Sample(case_id, "zi_hour", CalendarType.SOLAR, birth_date, time.fromisoformat(clock))


def dst_samples() -> Iterator[Sample]:
    for day_text, clock in DST_CASES:
        case_id = f"dst-{day_text}-{clock.replace(':', '')}"
        yield Sample(
            case_id, "dst", CalendarType.SOLAR, date.fromisoformat(day_text), time.fromisoformat(clock)
        )


def time_unknown_samples(rng: random.Random) -> Iterator[Sample]:
    for index in range(TIME_UNKNOWN_RANDOM_COUNT):
        birth_date = _random_local_minute(rng).date()
        yield Sample(f"unknown-{index + 1:02d}", "time_unknown", CalendarType.SOLAR, birth_date, None)
    for year in range(FIRST_BIRTH_YEAR, LAST_BIRTH_YEAR + 1, TIME_UNKNOWN_IPCHUN_STEP):
        ipchun = _ipchun_local(year)
        note = f"입춘일. 입절 {_format_minute(ipchun)}"
        yield Sample(
            f"unknown-ipchun-{year}", "time_unknown", CalendarType.SOLAR, ipchun.date(), None, note=note
        )


def lunar_samples(rng: random.Random) -> Iterator[Sample]:
    """평달 음력 입력. 그해에 없는 날(30일)이 뽑히면 29일로 줄인다."""
    for index in range(LUNAR_RANDOM_COUNT):
        year = rng.randint(FIRST_BIRTH_YEAR, LAST_BIRTH_YEAR)
        lunar = _existing_lunar(year, rng.randint(1, 12), rng.randint(1, 30), is_leap_month=False)
        birth_time = _random_time_or_unknown(rng)
        yield Sample(f"lunar-{index + 1:02d}", "lunar", CalendarType.LUNAR, lunar, birth_time)


def leap_month_samples(rng: random.Random) -> Iterator[Sample]:
    """윤달 음력 입력. 윤달이 있는 해를 무작위로 골라 그 윤달의 날을 넣는다."""
    leap_months = [
        (year, month)
        for year in range(FIRST_BIRTH_YEAR, LAST_BIRTH_YEAR + 1)
        for month in range(1, 13)
        if korean_lunar.month_has_leap(year, month)
    ]
    for index, (year, month) in enumerate(sorted(rng.sample(leap_months, LEAP_MONTH_COUNT))):
        lunar = _existing_lunar(year, month, rng.randint(1, 30), is_leap_month=True)
        birth_time = _random_time_or_unknown(rng)
        yield Sample(
            f"leap-{index + 1:02d}", "lunar_leap", CalendarType.LUNAR, lunar, birth_time, is_leap_month=True
        )


def _around_jie(case_prefix: str, category: str, jie_local: datetime, label: str) -> Iterator[Sample]:
    """입절 시각(초 버림)의 5분 전과 5분 뒤. 분 단위 입력이라 뒤쪽은 늘 입절 뒤다."""
    jie_minute = jie_local.replace(second=0, microsecond=0, tzinfo=None)
    note = f"{label} {_format_minute(jie_local)}"
    for suffix, birth in (("before", jie_minute - JIE_OFFSET), ("after", jie_minute + JIE_OFFSET)):
        yield Sample(
            f"{case_prefix}-{suffix}", category, CalendarType.SOLAR, birth.date(), birth.time(), note=note
        )


def _ipchun_local(year: int) -> datetime:
    """그해 입춘 입절 시각(서울 현지). 2월 1일 직후의 절이 입춘이다."""
    return lunar_adapter.jie_times_around(datetime(year, 2, 1, tzinfo=UTC))[1].astimezone(ZONE)


def _random_local_minute(rng: random.Random) -> datetime:
    start = datetime(FIRST_BIRTH_YEAR, 1, 1)
    span_minutes = int((datetime(LAST_BIRTH_YEAR + 1, 1, 1) - start).total_seconds() // 60)
    return start + timedelta(minutes=rng.randrange(span_minutes))


def _random_time_or_unknown(rng: random.Random) -> time | None:
    if rng.random() < 0.2:
        return None
    return time(rng.randrange(24), rng.randrange(60))


def _existing_lunar(year: int, month: int, day: int, *, is_leap_month: bool) -> LunarDate:
    try:
        korean_lunar.lunar_to_solar(year, month, day, is_leap_month)
    except InvalidInputError:
        day = 29
    return LunarDate(year, month, day)


def _format_minute(moment: datetime) -> str:
    offset = moment.strftime("%z")
    return f"{moment.strftime('%Y-%m-%d %H:%M:%S')} {offset[:3]}:{offset[3:]}"


# --- 엔진 계산 ---


def birth_case(sample: Sample) -> dict[str, Any]:
    birth = BirthInput(
        calendar=sample.calendar,
        is_leap_month=sample.is_leap_month,
        date=sample.birth_date,
        time=sample.birth_time,
        gender=None,
        timezone=TIMEZONE,
        longitude=None,
    )
    natal = prepare_natal(birth)
    pillars = natal.chart.pillars
    case: dict[str, Any] = {
        "id": sample.case_id,
        "category": sample.category,
        "input": {
            "calendar": sample.calendar.name.lower(),
            "date": _date_text(sample.birth_date),
            "is_leap_month": sample.is_leap_month,
            "time": sample.birth_time.strftime("%H:%M") if sample.birth_time else None,
            "timezone": TIMEZONE,
        },
        "solar_date": natal.moment.solar_date.isoformat(),
        "corrected_time": natal.moment.corrected_local.isoformat() if natal.moment.time_known else None,
        "pillars": {
            "year": _ganzhi(pillars.year),
            "month": _ganzhi(pillars.month),
            "day": _ganzhi(pillars.day),
            "hour": _ganzhi(pillars.hour) if pillars.hour else None,
        },
        "element_weights": {
            element.name.lower(): round(weight, WEIGHT_DIGITS)
            for element, weight in natal.strength.element_weights.items()
        },
        "element_counts": _element_counts(pillars.year, pillars.month, pillars.day, pillars.hour),
        "notices": [notice.code.name for notice in natal.chart.notices],
    }
    if sample.note:
        case["note"] = sample.note
    return case


def _element_counts(*pillars: Pillar | None) -> dict[str, int]:
    """여덟 글자(시간 모름이면 여섯)의 겉 오행 개수. 일간 포함, 지장간 없음, 지지는 본 오행."""
    counts = dict.fromkeys((element.name.lower() for element in Element), 0)
    for pillar in pillars:
        if pillar is None:
            continue
        counts[pillar.stem.element.name.lower()] += 1
        counts[pillar.branch.element.name.lower()] += 1
    return counts


def seun_cases() -> list[dict[str, Any]]:
    return [
        {"year": year, "pillar": _ganzhi(year_pillar(year)), "ipchun": _format_minute(_ipchun_local(year))}
        for year in SEUN_YEARS
    ]


def day_pillar_cases(rng: random.Random) -> list[dict[str, Any]]:
    random_dates = {_random_local_minute(rng).date() for _ in range(DAY_PILLAR_RANDOM_COUNT)}
    jie_dates = {
        lunar_adapter.jie_times_around(datetime(year, month, 1, tzinfo=UTC))[1].astimezone(ZONE).date()
        for year in DAY_PILLAR_YEARS
        for month in range(1, 13)
    }
    rows = []
    for civil_date in sorted(random_dates | jie_dates | set(DAY_PILLAR_ANCHORS)):
        pillar = lunar_adapter.day_pillar(civil_date)
        row: dict[str, Any] = {"date": civil_date.isoformat(), "pillar": _ganzhi(pillar)}
        if civil_date in jie_dates:
            row["solar_term_day"] = True
        rows.append(row)
    return rows


def ten_god_cases() -> list[dict[str, str]]:
    """A(일간)에게 B가 무엇인지. 100쌍 전부이므로 B에게 A도 들어 있다."""
    return [
        {
            "day_stem": day_stem.hanja,
            "other_stem": other.hanja,
            "ten_god": ten_god(day_stem, other).name,
            "ten_god_ko": TEN_GOD_KOREAN[ten_god(day_stem, other)],
        }
        for day_stem in Stem
        for other in Stem
    ]


def element_basis() -> dict[str, Any]:
    """element_weights를 다시 셀 수 있는 표: 자리별 가중치와 지지별 지장간(정기부터)과 비율."""
    return {
        "stem_weight": STEM_WEIGHT,
        "branch_weight": BRANCH_WEIGHT,
        "month_branch_weight": MONTH_BRANCH_WEIGHT,
        "day_stem_included": False,
        "hidden_stems": {
            branch.hanja: [
                {"stem": stem.hanja, "ratio": ratio}
                for stem, ratio in zip(
                    lunar_adapter.hidden_stems(branch),
                    hidden_stem_ratios(len(lunar_adapter.hidden_stems(branch))),
                    strict=True,
                )
            ]
            for branch in Branch
        },
        "stem_elements": {stem.hanja: stem.element.name.lower() for stem in Stem},
        "branch_elements": {branch.hanja: branch.element.name.lower() for branch in Branch},
    }


def build() -> dict[str, Any]:
    rng = random.Random(SEED)
    births = [birth_case(sample) for sample in birth_samples(rng)]
    return {
        "about": "엔진 정답 사례(#1413). 기준과 필드 뜻은 core/docs/manseryeok-cases.md, "
        "다시 뽑기는 core에서 uv run python tools/manseryeok_cases.py",
        "basis": {
            "timezone": TIMEZONE,
            "zi_hour": "unified",
            "longitude_correction": "representative_127.5",
            "equation_of_time": False,
            "solar_terms": "lunar-python 1.4.8 (UTC+8 기준 절입 시각을 절대 시각으로 비교)",
            "day_pillar_of_date": "local_noon",
        },
        "element_basis": element_basis(),
        "births": births,
        "seun": seun_cases(),
        "day_pillars": day_pillar_cases(rng),
        "ten_gods": ten_god_cases(),
    }


def _ganzhi(pillar: Pillar) -> str:
    return pillar.stem.hanja + pillar.branch.hanja


def _date_text(value: date | LunarDate) -> str:
    if isinstance(value, LunarDate):
        return f"{value.year:04d}-{value.month:02d}-{value.day:02d}"
    return value.isoformat()


def render(data: dict[str, Any]) -> str:
    return json.dumps(data, ensure_ascii=False, indent=1) + "\n"


def main() -> None:
    OUT.write_text(render(build()), encoding="utf-8")
    print(OUT.relative_to(CORE_DIR))


if __name__ == "__main__":
    main()
