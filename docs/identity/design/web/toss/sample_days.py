"""가상 인물의 2027 정미년 366일 등급을 엔진으로 계산해 sample_days.json에 쓴다(시안과 명세의 예시 무늬용).

사용(저장소 루트): PYTHONDONTWRITEBYTECODE=1 core/.venv/bin/python docs/identity/design/web/toss/sample_days.py
등급 글자: a 아주 잘 풀리는 날, b 잘 풀리는 날, c 무난한 날, d 조심할 날. 첫 글자가 2027년 2월 4일이다.
"""
import json
from collections import Counter
from datetime import date
from pathlib import Path
from unittest.mock import MagicMock

from myungli_engine._gen.myungli.engine.v1 import engine_pb2 as pb
from myungli_engine.grpc_api import server

START, END = date(2027, 2, 4), date(2028, 2, 4)
LEVELS = {
    pb.LUCK_LEVEL_VERY_GOOD: "a", pb.LUCK_LEVEL_GOOD: "b",
    pb.LUCK_LEVEL_NEUTRAL: "c", pb.LUCK_LEVEL_CAUTION: "d",
}
PEOPLE = [
    ("1997-04-12", (14, 30), pb.GENDER_FEMALE),
    ("1964-10-03", (6, 20), pb.GENDER_FEMALE),
    ("1989-07-21", (22, 10), pb.GENDER_MALE),
    ("2001-01-15", None, pb.GENDER_MALE),
]


def days_of(birth: pb.BirthInfo, service) -> str:
    levels = ""
    for index in range(13):
        year, month = 2027 + (index + 1) // 12, (index + 1) % 12 + 1
        request = pb.MonthRequest(birth=birth, year=year, month=month, current_timezone="Asia/Seoul")
        for day in service.GetMonthCalendar(request, MagicMock()).days:
            if START <= date(day.date.year, day.date.month, day.date.day) <= END:
                levels += LEVELS[day.luck_level]
    return levels


def main() -> None:
    service = next(value for name, value in vars(server).items() if name.endswith("Servicer") and value.__module__ == server.__name__)()
    out = []
    for born, time, gender in PEOPLE:
        year, month, day = map(int, born.split("-"))
        birth = pb.BirthInfo(
            calendar=pb.CALENDAR_TYPE_SOLAR, date=pb.LocalDate(year=year, month=month, day=day),
            gender=gender, timezone="Asia/Seoul",
        )
        if time:
            birth.time.CopyFrom(pb.LocalTime(hour=time[0], minute=time[1]))
        levels = days_of(birth, service)
        out.append({"born": born, "days": levels})
        print(born, len(levels), dict(sorted(Counter(levels).items())))
    path = Path(__file__).with_name("sample_days.json")
    path.write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
