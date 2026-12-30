"""신년 리포트의 달 글이 나이마다 다른 글인지 지킵니다(W108, AQ10 E15)."""

import re
from collections import defaultdict
from pathlib import Path

import yaml

CONTENT = Path(__file__).parents[2] / "content/ko/new_year.yaml"
SENTENCE_END = re.compile(r"(?<=[.?!])\s")
MONTH = "new_year_2027.month."
MAX_SHARED = 0.25


def test_teen_and_senior_months_differ() -> None:
    sentences: dict[tuple[str, str], list[str]] = defaultdict(list)
    for entry in yaml.safe_load(CONTENT.read_text(encoding="utf-8")):
        key = entry["key"]
        age = key.rsplit(".", 1)[-1]
        if key.startswith(MONTH) and age in ("teen", "senior"):
            day_stem = key.removeprefix(MONTH).split(".")[0]
            sentences[day_stem, age] += SENTENCE_END.split(entry["text"])

    day_stems = {day_stem for day_stem, _ in sentences}
    assert len(day_stems) == 10
    for day_stem in day_stems:
        senior = set(sentences[day_stem, "senior"])
        teen = sentences[day_stem, "teen"]
        shared = [sentence for sentence in teen if sentence in senior]
        assert len(shared) <= len(teen) * MAX_SHARED, (day_stem, shared)
