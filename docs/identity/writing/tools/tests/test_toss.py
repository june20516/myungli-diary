"""토스 미니앱 화면 문구 테스트(#1908, D164)."""

import json
from pathlib import Path

from mlw.completeness import RULE_MISSING, check_completeness
from mlw.ia import RULE_UNKNOWN, Ia, check_ia
from mlw.model import LANGS, Entry, ParamKind, Slot
from mlw.toss import RULE_FILL, RULE_LENGTH, TOSS_FILE, check_toss, render_toss_files, toss_placements

TITLE = "toss-list.row.title"
LABEL = "toss-report.month.flow.label"
PLACES = {TITLE: {"max": 8, "fill": {"name": 10}}, LABEL: {"max": 7}}


def make_slot(keys: tuple[str, ...], group: str = "toss") -> Slot:
    params: dict[str, dict[str, ParamKind]] = {key: {} for key in keys}
    return Slot(
        id="toss-list",
        where="시험",
        purpose="guide",
        types=(),
        variants=1,
        keys=params,
        co_display=(),
        max_length={},
        allowed=frozenset(),
        forbidden=frozenset(),
        examples={},
        line=1,
        file=Path("slots") / group / "toss.yaml",
    )


def make_entry(key: str, text: str) -> Entry:
    return Entry(Path("content/ko/toss.yaml"), 1, "toss-list", key, None, 1, "ko", text)


SLOTS = {"toss-list": make_slot((TITLE, f"{LABEL}#good", f"{LABEL}#caution"))}


def test_placements_come_from_keys_without_case() -> None:
    assert toss_placements(SLOTS["toss-list"]) == (TITLE, LABEL)


def test_ia_reports_key_outside_ia() -> None:
    ia = Ia(slots={TITLE: "ui"}, roles={}, components=frozenset())
    findings = check_ia(SLOTS, ia)
    assert [finding.rule_id for finding in findings] == [RULE_UNKNOWN]
    assert LABEL in findings[0].message


def test_length_counts_text_without_fill() -> None:
    fits = make_entry(TITLE, "{name}의 2027년")
    too_long = make_entry(f"{LABEL}#good", "아주 힘이 붙는 달")
    findings = check_toss(SLOTS, [fits, too_long], PLACES)
    assert [finding.rule_id for finding in findings] == [RULE_LENGTH]


def test_fill_must_be_in_design_table() -> None:
    findings = check_toss(SLOTS, [make_entry(TITLE, "{date}")], PLACES)
    assert [finding.rule_id for finding in findings] == [RULE_FILL]


def test_only_korean_is_required() -> None:
    entries = [make_entry(TITLE, "가"), make_entry(f"{LABEL}#good", "나")]
    findings = check_completeness(SLOTS, entries, [], LANGS)
    assert [finding.rule_id for finding in findings] == [RULE_MISSING]
    assert "언어 ko" in findings[0].message


def test_render_groups_cases_by_place() -> None:
    entries = [make_entry(TITLE, "가"), make_entry(f"{LABEL}#good", "나"), make_entry(f"{LABEL}#caution", "다")]
    assert json.loads(render_toss_files(SLOTS, entries)[TOSS_FILE]) == {
        TITLE: {"text": "가"},
        LABEL: {"good": "나", "caution": "다"},
    }
