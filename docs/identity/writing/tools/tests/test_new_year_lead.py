"""신년 리포트에서 굵게 보이는 첫 문장의 길이를 지킵니다(W106).

server가 이어 붙인 단락의 첫 마침표, 물음표, 느낌표에서 나누므로 첫 문장이 길면 요점이 흐려집니다.
"""

import re
from pathlib import Path

import yaml

CONTENT = Path(__file__).parents[2] / "content/ko/new_year.yaml"
SENTENCE_END = re.compile(r"(?<=[.?!])\s")
BODY_MAX = 54
CARD_MAX = 45
CARD_KEYS = (
    "new_year.tag.", "new_year.day.", "new_year.glance.",
    "new_year_2027.month.", "new_year_2027.month_past.", "new_year_2027.glance.", "new_year_2027.remember.",
)
# 단락의 뒤에 이어 붙거나 굵게 보이지 않는 글입니다.
NOT_LEADING = (
    "stem_role", "branch_role", "recover", "wrap_", "best_reason", "day.best.", ".title",
)


def test_leading_sentences_fit() -> None:
    too_long = []
    for entry in yaml.safe_load(CONTENT.read_text(encoding="utf-8")):
        key, text = entry["key"], entry["text"]
        if any(part in key for part in NOT_LEADING):
            continue
        lead = SENTENCE_END.split(text)[0]
        if len(lead) > (CARD_MAX if key.startswith(CARD_KEYS) else BODY_MAX):
            too_long.append((key, len(lead)))
    assert not too_long
