"""가상의 사람들에 대한 엔진의 답을 기록한다(D164, #1918). 조합 시험이 엔진 없이 읽는다.

실행(core/에서):
  시험용 셋: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 fixtures
  조합 검사: uv run --frozen python ../server/internal/report/newyear/record_people.py 2027 <사람 수> <파일>   (1만 명에 약 15분)
             이어서 server/에서 NEW_YEAR_PEOPLE=<파일> go test ./internal/report/newyear/ -run TestCompose_ManyPeople -v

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

ENGINE = MyungliEngineServicer()

# 시험용: 시간을 아는 양력, 시간을 모르는 음력 윤달, 첫 대운 전의 아이
FIXTURES = {
    "known": {"date": (1997, 4, 12), "time": (14, 30), "gender": "female"},
    "unknown": {"date": (1968, 7, 12), "lunar": True, "leap": True, "gender": "female"},
    "earth": {"date": (2012, 11, 3), "time": (6, 0), "gender": "male"},
}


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
                date=d.date, luck_level=d.luck_level, score=d.score, day_virtues=d.day_virtues,
                relations=d.relations, shinsal=d.shinsal, kind=d.kind,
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


def main():
    year = int(sys.argv[1])
    if sys.argv[2] == "fixtures":
        for name, person in FIXTURES.items():
            out = Path(__file__).with_name("testdata") / f"{name}.json"
            out.parent.mkdir(exist_ok=True)
            out.write_text(record((year, person)) + "\n")
        return
    with Pool(PROCESSES) as pool, gzip.open(sys.argv[3], "wt", compresslevel=3) as out:
        for line in pool.imap(record, ((year, p) for p in random_people(int(sys.argv[2]))), chunksize=20):
            out.write(line + "\n")


if __name__ == "__main__":
    main()
