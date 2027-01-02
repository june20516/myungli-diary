"""가상의 사람들에 대한 엔진의 답을 기록한다(D164, #1918). 조합 시험이 엔진 없이 읽는다.

실행(core/에서):
  시험용 셋: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 fixtures
  이름표 비율: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 sample <사람 수> <파일>   (1만 명이면 두 벌이라 약 40분)
             이어서 server/에서 NEW_YEAR_TAG_SAMPLE=<파일> go test ./internal/report/newyear/ -run TestTagShareTable -v
  조합 검사: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 <사람 수> <파일>   (1만 명에 약 20분)
             이어서 server/에서 NEW_YEAR_PEOPLE=<파일> go test ./internal/report/newyear/ -run TestCompose_ManyPeople -v
  읽기용 조립본: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 readers <파일>
             이어서 server/에서 NEW_YEAR_PEOPLE=<파일> NEW_YEAR_COPY_DIR=<폴더> go test ./internal/report/newyear/ -run TestWriteReadingCopy

한 줄이 한 사람이고, 리포트가 쓰지 않는 판정 근거와 문장 매개변수는 뺀다.
"""

import base64
import gzip
import json
import random
import sys
from datetime import date, timedelta
from multiprocessing import Pool
from pathlib import Path

from myungli_engine._gen.myungli.engine.v1 import engine_pb2 as pb
from myungli_engine.grpc_api.server import MyungliEngineServicer

PROCESSES = 6
SEED = 20270204
FIRST_BIRTH, LAST_BIRTH = date(1935, 1, 1), date(2012, 12, 31)
# 비율은 조합 검사와 다른 사람으로 잰다.
SAMPLE_SEED = 2027
SAMPLE_FIRST_BIRTH = date(1948, 1, 1)

ENGINE = MyungliEngineServicer()

# 시험용: 시간을 아는 양력, 시간을 모르는 음력 윤달, 첫 대운 전의 아이, 용신이 화와 토인 어른(AQ11-S4),
# 1만 명 가운데 특별한 날이 가장 많은 사람(busy), 서로 가장 겹치는 사람(overlap), 2028년 1월에 하루만 남는 사람(sparse), 이름표가 둘인 사람(two_tags)(AQ12, #2121),
# 두 이름표의 날이 31일 모두 같은 사람(same_dates), 입춘 전에 태어나 띠가 생일의 해와 다르고 조심할 때가 둘인 사람(before_ipchun)(AQ13, #2172)
FIXTURES = {
    "known": {"date": (1997, 4, 12), "time": (14, 30), "gender": "female"},
    "unknown": {"date": (1968, 7, 12), "lunar": True, "leap": True, "gender": "female"},
    "earth": {"date": (2012, 11, 3), "time": (6, 0), "gender": "male"},
    "fire": {"date": (1993, 9, 24), "time": (11, 20), "gender": "female"},
    "earth_adult": {"date": (1965, 9, 16), "time": (7, 30), "gender": "male"},
    "busy": {"date": (1975, 6, 5), "time": (16, 24), "gender": "female"},
    "overlap": {"date": (1960, 8, 15), "time": (4, 15), "gender": "female"},
    "two_tags": {"date": (1950, 5, 2), "time": (15, 13), "gender": "female"},
    "sparse": {"date": (2005, 5, 29), "time": (14, 55), "gender": "male"},
    "same_dates": {"date": (1990, 12, 24), "time": (19, 45), "gender": "female"},
    "before_ipchun": {"date": (2002, 1, 26), "time": (20, 22), "gender": "male"},
}

# 조립본을 읽을 가상의 열두 사람: 만 14, 16, 24, 29, 36, 45, 52, 71, 89, 33, 61, 40세(2027-02-04). 71세와 89세는 태어난 시간을 모른다.
# 다섯 용신과 열 천간이 모두 있다(AQ11-S4).
READERS = [
    {"date": (2012, 5, 20), "time": (8, 10), "gender": "female"},
    {"date": (2010, 9, 14), "time": (21, 40), "gender": "male"},
    {"date": (2002, 6, 3), "time": (13, 5), "gender": "male"},
    {"date": (1997, 4, 12), "time": (14, 30), "gender": "female"},
    {"date": (1990, 8, 27), "time": (5, 20), "gender": "male"},
    {"date": (1981, 3, 9), "time": (18, 45), "gender": "female"},
    {"date": (1974, 11, 2), "time": (10, 15), "gender": "male"},
    {"date": (1955, 7, 18), "gender": "female"},
    {"date": (1937, 10, 25), "gender": "male"},
    {"date": (1993, 9, 24), "time": (11, 20), "gender": "female"},
    {"date": (1965, 9, 16), "time": (7, 30), "gender": "male"},
    {"date": (1986, 4, 15), "time": (20, 10), "gender": "female"},
]


class Context:
    def abort(self, code, details):
        raise RuntimeError(f"{code}: {details}")


def birth_info(person):
    year, month, day = person["date"]
    info = pb.BirthInfo(
        calendar=pb.CALENDAR_TYPE_LUNAR if person.get("lunar") else pb.CALENDAR_TYPE_SOLAR,
        is_leap_month=person.get("leap", False),
        date=pb.LocalDate(year=year, month=month, day=day),
        gender=pb.GENDER_MALE if person["gender"] == "male" else pb.GENDER_FEMALE,
        timezone="Asia/Seoul",
    )
    if "time" in person:
        info.time.CopyFrom(pb.LocalTime(hour=person["time"][0], minute=person["time"][1]))
    return info


def encode(message):
    return base64.b64encode(message.SerializeToString(deterministic=True)).decode()


def record(args):
    year, person = args
    birth = birth_info(person)
    full = ENGINE.GetChart(pb.ChartRequest(birth=birth, as_of=pb.LocalDate(year=year, month=2, day=4)), Context())
    chart = pb.ChartResponse(pillars=full.pillars, strength=pb.Strength(level=full.strength.level))
    chart.yongsin.yongsin = full.yongsin.yongsin
    for shinsal in full.shinsal:
        chart.shinsal.add(kind=shinsal.kind)
    for period in full.daeun.periods:
        chart.daeun.periods.add(start_year=period.start_year)

    luck = ENGINE.GetYearLuck(pb.YearLuckRequest(birth=birth, year=year), Context())
    luck.ClearField("meta")
    for reading in [luck.reading, *(m.reading for m in luck.months)]:
        for part in (reading, reading.stem, reading.branch, *reading.groups):
            for field in ("judgment", "twelve_stage_judgment", "flow_judgment"):
                if field in part.DESCRIPTOR.fields_by_name:
                    part.ClearField(field)
    for part in (luck, *luck.months):
        for field in ("daeun_overlap", "year_overlap"):
            if field in part.DESCRIPTOR.fields_by_name and part.HasField(field):
                getattr(part, field).ClearField("judgment")

    days = pb.MonthResponse()
    for i in range(13):
        y, m = year + (i + 1) // 12, (i + 1) % 12 + 1
        month = ENGINE.GetMonthCalendar(pb.MonthRequest(birth=birth, year=y, month=m, current_timezone="Asia/Seoul"), Context())
        for d in month.days:
            days.days.add(
                date=d.date, pillar=d.pillar, luck_level=d.luck_level, score=d.score, day_virtues=d.day_virtues,
                relations=d.relations, shinsal=d.shinsal, kind=d.kind,
                stem_ten_god=d.stem_ten_god, branch_ten_god=d.branch_ten_god, is_cheonsa_day=d.is_cheonsa_day,
                triple_hap=d.triple_hap if d.HasField("triple_hap") else None,
            )
    solar = person["date"]
    if person.get("lunar"):
        lunar = ENGINE.ConvertLunarDate(pb.LunarDateRequest(date=birth.date, is_leap_month=birth.is_leap_month), Context()).solar
        solar = (lunar.year, lunar.month, lunar.day)
    return json.dumps({"bornOn": date(*solar).isoformat(), "chart": encode(chart), "year": encode(luck), "days": encode(days)})


def random_people(count):
    rng = random.Random(SEED)
    for _ in range(count):
        born = FIRST_BIRTH + timedelta(rng.randrange((LAST_BIRTH - FIRST_BIRTH).days + 1))
        person = {"date": (born.year, born.month, born.day), "gender": rng.choice(["male", "female"])}
        if rng.random() < 0.7:
            person["time"] = (rng.randrange(24), rng.randrange(60))
        yield person


def sample_people(count):
    """이름표의 비율을 재는 사람. 태어난 날을 고르게 뽑고, 한 사람을 시간을 알 때와 모를 때로 한 번씩 낸다."""
    rng = random.Random(SAMPLE_SEED)
    for _ in range(count):
        born = SAMPLE_FIRST_BIRTH + timedelta(rng.randrange((LAST_BIRTH - SAMPLE_FIRST_BIRTH).days + 1))
        person = {"date": (born.year, born.month, born.day), "gender": rng.choice(["male", "female"])}
        yield {**person, "time": (rng.randrange(24), rng.randrange(60))}
        yield person


def write_people(year, people, path):
    with Pool(PROCESSES) as pool, gzip.open(path, "wt", compresslevel=3) as out:
        for line in pool.imap(record, ((year, p) for p in people), chunksize=20):
            out.write(line + "\n")


def main():
    year = int(sys.argv[1])
    if sys.argv[2] == "fixtures":
        for name, person in FIXTURES.items():
            out = Path(__file__).with_name("testdata") / f"{name}.json"
            out.parent.mkdir(exist_ok=True)
            out.write_text(record((year, person)) + "\n")
        return
    if sys.argv[2] == "sample":
        write_people(year, sample_people(int(sys.argv[3])), sys.argv[4])
        return
    if sys.argv[2] == "readers":
        write_people(year, READERS, sys.argv[3])
        return
    write_people(year, random_people(int(sys.argv[2])), sys.argv[3])


if __name__ == "__main__":
    main()
