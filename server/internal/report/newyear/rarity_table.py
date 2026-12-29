"""신년 리포트의 "나와 같은 2027년" 표(rarity_2027.json)를 만든다(D164, #1918).

한 해의 풀이가 똑같이 나오는 사람의 비율이다. 같다는 것은 일간, 용신, 해와 원국이 만나는 관계와 자리가 모두 같다는 뜻이다.
연주가 한 바퀴 도는 60년(1950~2009)의 모든 날에 열두 시진을 하나씩 넣어 엔진에 묻고 센다. 태어난 시간을 모르는 사람은 따로 센다.

실행(core/에서, 약 10분): uv run --frozen python ../server/internal/report/newyear/rarity_table.py 2027
"""

import json
import sys
from collections import Counter
from datetime import date, timedelta
from math import floor, log10
from multiprocessing import Pool
from pathlib import Path

from myungli_engine._gen.myungli.engine.v1 import engine_pb2 as pb
from myungli_engine.grpc_api.server import MyungliEngineServicer
from myungli_engine.version import RULESET_VERSION

FIRST_DAY, DAYS = date(1950, 1, 1), 21915
# 서울의 시진은 23시 30분에 시작하므로 짝수 시 정각은 시진마다 한 번씩 든다.
HOURS = range(0, 24, 2)
# 이보다 드물면 표에 넣지 않는다. 리포트는 "5,000명 중 1명도 안 됨"으로 보인다.
RAREST = 5000
PROCESSES = 6

ENGINE = MyungliEngineServicer()


class Context:
    def abort(self, code, details):
        raise RuntimeError(f"{code}: {details}")


def short(enum, value, prefix):
    return enum.Name(value).removeprefix(prefix).lower()


def key(year, birth):
    """Go의 rarityKey와 같은 모양이다."""
    chart = ENGINE.GetChart(pb.ChartRequest(birth=birth, as_of=pb.LocalDate(year=year, month=2, day=4)), Context())
    reading = ENGINE.GetYearLuck(pb.YearLuckRequest(birth=birth, year=year), Context()).reading
    meets = sorted(
        f"{short(pb.RelationKind, r.kind, 'RELATION_KIND_')}.{short(pb.Position, r.natal_position, 'POSITION_')}"
        for r in reading.relations
        if not r.suppressed_by
    )
    stem = short(pb.Stem, chart.pillars.day.stem, "STEM_")
    yongsin = short(pb.Element, chart.yongsin.yongsin, "ELEMENT_")
    return "|".join([stem, yongsin, ",".join(meets)])


def count_day(args):
    year, offset = args
    day = FIRST_DAY + timedelta(offset)
    birth = {
        "calendar": pb.CALENDAR_TYPE_SOLAR,
        "date": pb.LocalDate(year=day.year, month=day.month, day=day.day),
        "gender": pb.GENDER_FEMALE,
        "timezone": "Asia/Seoul",
    }
    known = [key(year, pb.BirthInfo(**birth, time=pb.LocalTime(hour=hour))) for hour in HOURS]
    return known, key(year, pb.BirthInfo(**birth))


def one_in(count, total):
    """유효숫자 두 자리로 어림한다."""
    exact = total / count
    unit = 10 ** max(0, floor(log10(exact)) - 1)
    return round(exact / unit) * unit


def table(counts):
    total = counts.total()
    return {k: one_in(n, total) for k, n in sorted(counts.items()) if total / n <= RAREST}


def main():
    year = int(sys.argv[1])
    known, unknown = Counter(), Counter()
    with Pool(PROCESSES) as pool:
        jobs = ((year, offset) for offset in range(DAYS))
        for known_keys, unknown_key in pool.imap_unordered(count_day, jobs, chunksize=50):
            known.update(known_keys)
            unknown[unknown_key] += 1
    result = {"rulesetVersion": RULESET_VERSION, "timeKnown": table(known), "timeUnknown": table(unknown)}
    out = Path(__file__).with_name(f"rarity_{year}.json")
    out.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n")
    print(f"known {known.total()}명 {len(known)}가지, unknown {unknown.total()}명 {len(unknown)}가지")


if __name__ == "__main__":
    main()
