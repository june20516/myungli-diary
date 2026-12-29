"""시간대마다 서머타임 구간과 양(분)을 적은 표를 만듭니다.

앱이 쓰는 `moment-timezone` 자료에는 오프셋만 있고 서머타임 여부가 없습니다. 오프셋만으로는 가릴 수
없어(런던의 +1은 1941년에 서머타임, 1969년에 표준시), core 엔진과 같은 Python zoneinfo `dst()`로 표를 만듭니다.
자료는 실행하는 컴퓨터의 것이 아니라 `tzdata` 패키지이고, 판은 `moment.tz.dataVersion`과 맞춥니다(2026f면 2026.6).

app-rn/에서 실행합니다.
    uv run --no-project --with tzdata==2026.6 python tool/timezone/gen_dst_periods.py src/features/calc-basis/gen/dst-periods.json

모양: `zones`는 시간대 이름 → `periods`의 순번이고, 서머타임이 없던 시간대는 없습니다.
`periods`의 한 줄은 [시작한 UTC 분, 그때부터의 서머타임 분]을 이어 적은 것입니다. 첫 시작 전은 0분입니다.
"""

from __future__ import annotations

import bisect
import json
import sys
import zoneinfo
from collections.abc import Iterator
from datetime import UTC, datetime
from importlib.metadata import version

# 전환 시각의 목록은 C 구현에서 읽을 수 없어, 같은 계산을 하는 Python 구현을 씁니다.
from zoneinfo._zoneinfo import ZoneInfo

FIRST_YEAR = 1900
LAST_YEAR = 2037  # moment-timezone 자료가 전환을 낱낱이 적어 둔 마지막 해
DAY = 24 * 60 * 60
MINUTE = 60


START = int(datetime(FIRST_YEAR, 1, 1, tzinfo=UTC).timestamp())
END = int(datetime(LAST_YEAR + 1, 1, 1, tzinfo=UTC).timestamp())


def dst_minutes_at(zone: ZoneInfo, timestamp: int) -> int:
    dst = datetime.fromtimestamp(timestamp, UTC).astimezone(zone).dst()
    assert dst is not None
    return int(dst.total_seconds() // MINUTE)


def transitions(zone: ZoneInfo) -> Iterator[int]:
    """서머타임이 바뀔 수 있는 UTC 시각들. 자료는 되풀이되는 규칙이 시작된 뒤의 전환을 목록에 적지 않습니다."""
    listed = [at for at in zone._trans_utc if START < at < END]
    yield START
    yield from listed
    for day in range(listed[-1] if listed else START, END, DAY):
        before = dst_minutes_at(zone, day)
        if dst_minutes_at(zone, day + DAY) != before:
            yield first_change(zone, day, before)


def first_change(zone: ZoneInfo, day: int, before: int) -> int:
    """`day`부터 하루 안에서 서머타임이 `before`에서 바뀌는 첫 분."""
    minutes = range(day, day + DAY + MINUTE, MINUTE)
    return minutes[bisect.bisect_left(minutes, True, key=lambda at: dst_minutes_at(zone, at) != before)]


def dst_periods(name: str) -> list[int]:
    zone = ZoneInfo.no_cache(name)
    periods: list[int] = []
    current = 0
    for timestamp in transitions(zone):
        minutes = dst_minutes_at(zone, timestamp)
        if minutes != current:
            periods += [timestamp // MINUTE, minutes]
            current = minutes
    return periods


def main() -> None:
    output = sys.argv[1]
    zoneinfo.reset_tzpath(to=())

    zones: dict[str, int] = {}
    order: dict[tuple[int, ...], int] = {}
    for name in sorted(zoneinfo.available_timezones()):
        if periods := dst_periods(name):
            zones[name] = order.setdefault(tuple(periods), len(order))

    table = {"tzdata": version("tzdata"), "zones": zones, "periods": list(order)}
    with open(output, "w", encoding="utf-8") as file:
        json.dump(table, file, separators=(",", ":"))
        file.write("\n")
    print(f"tzdata {table['tzdata']}: 시간대 {len(zones)}개, 서로 다른 표 {len(order)}개")


if __name__ == "__main__":
    main()
