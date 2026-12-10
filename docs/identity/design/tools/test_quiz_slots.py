"""quiz_slots.py: v2 글 자리 표의 규칙, 상한 계산, README 표 일치."""
from __future__ import annotations

import quiz_slots as qs

SPEC = {"fonts": {"hand": {"name": "Gaegu 700", "em": 0.82, "widths": {
    "hangul": 0.825, "space": 0.42, "digit": 0.511, "latin": 0.446, "upper": 0.543, "punct": 0.487, "other": 0.865}}}}


def slot(**over: object) -> dict:
    base = {"slot": "result.name", "keys": ["results[].name"], "states": ["result-basic"], "font": "hand",
            "size": 20, "width": [164, 200], "lines": 2, "overflow": "wrap-shrink", "min": 16}
    base.update(over)
    return base


def test_capacity_counts_hangul_per_line_times_lines():
    # 164 / (20 x 0.82) = 10자, 200 / 16.4 = 12자, 두 줄
    assert qs.capacity(SPEC, slot()) == [20, 24]


def test_capacity_uses_size_per_viewport():
    assert qs.capacity(SPEC, slot(size=[20, 25], width=[164, 205], lines=1)) == [10, 10]


def test_errors_flag_shrink_without_min_and_unknown_state():
    spec = {**SPEC, "slots": [slot(min=0), slot(slot="start.title", states=["nowhere"])]}
    found = qs.errors(spec)
    assert any("min" in e for e in found)
    assert any("모르는 상태" in e for e in found)


def test_errors_flag_multi_line_shrink_and_bad_name():
    spec = {**SPEC, "slots": [slot(overflow="shrink"), slot(slot="Bad")]}
    found = qs.errors(spec)
    assert any("한 줄 자리" in e for e in found)
    assert any("낙타 표기" in e for e in found)


def test_values_walks_lists_dicts_and_nested_lists():
    copy = {"ui": {"title": "가"}, "results": [{"why": ["나", "다"]}, {"why": ["라"]}], "year": {"a": {"text": "마"}}}
    assert list(qs.values(copy, ["ui", "title"])) == ["가"]
    assert list(qs.values(copy, ["results[]", "why[]"])) == ["나", "다", "라"]
    assert list(qs.values(copy, ["year", "*", "text"])) == ["마"]


def test_over_copy_checks_slash_parts_per_line():
    spec = {**SPEC, "slots": [slot(slot="start.title", keys=["ui.t"], width=[82, 82], slash=True)]}
    # 줄 폭 82px, 20px 한글 16.5px: "가나다라/마바" 두 줄, "가나다라마바/사" 세 줄(16px로 줄이면 두 줄)
    assert qs.over_copy(spec, {"ui": {"t": "가나다라/마바"}}) == []
    assert len(qs.over_copy(spec, {"ui": {"t": "가나다라마바/사"}})) == 1


def test_real_specs_are_valid_and_readme_tables_match():
    for test in qs.TESTS:
        spec = qs.load(test)
        assert qs.errors(spec) == [], test
        readme = qs.readme_path(test).read_text(encoding="utf-8")
        assert qs.with_table(readme, qs.table(spec)) == readme, f"{test}: quiz_slots.py --write"


WIDTHS = {"hangul": 1.0, "space": 0.5, "digit": 0.5, "latin": 0.5, "upper": 0.5, "punct": 0.5, "other": 1.0}


def test_count_lines_breaks_at_spaces_like_keep_all():
    # 줄 폭 5자: "가나 다라" 4.5 한 줄, "가나 다라 마바" 둘째 낱말까지 한 줄 뒤 "마바"가 다음 줄
    assert qs.count_lines("가나 다라", 5, 1, WIDTHS) == 1
    assert qs.count_lines("가나 다라 마바", 5, 1, WIDTHS) == 2


def test_count_lines_splits_word_longer_than_line():
    assert qs.count_lines("가나다라마바사", 5, 1, WIDTHS) == 2


def test_fill_prefers_slot_values_then_defaults():
    assert qs.fill("{n}번째", {"n": "12"}) == "12번째"
    assert qs.fill("{n}명", {}) == f"{qs.FILL_NUMBER}명"
    assert qs.fill("{goal:으로} 일치", {}) == f"{qs.FILL_NAME} 일치"


def test_real_specs_have_computed_caps_and_canonical_format():
    for test in qs.TESTS:
        spec = qs.load(test)
        assert qs.dump(qs.with_caps(spec)) == qs.spec_path(test).read_text(encoding="utf-8"), f"{test}: --write"


def test_errors_flag_bad_items_range_and_items_on_non_list_key():
    spec = {**SPEC, "slots": [
        slot(slot="why.line", keys=["results[].why[]"], items=[3, 2]),
        slot(slot="result.title", keys=["ui.title"], items=[1, 2]),
    ]}
    found = qs.errors(spec)
    assert any("why.line" in e and "items" in e for e in found)
    assert any("result.title" in e and "items" in e for e in found)


def test_list_sizes_counts_items_per_parent():
    copy = {"results": [{"id": "a", "why": ["나", "다"]}, {"id": "b", "why": ["라"]}]}
    assert list(qs.list_sizes(copy, ["results[]", "why[]"])) == [2, 1]


def test_over_copy_reports_item_count_outside_range():
    spec = {**SPEC, "slots": [slot(slot="why.line", keys=["results[].why[]"], items=[2, 3])]}
    ok = {"results": [{"why": ["가", "나"]}, {"why": ["가", "나", "다"]}]}
    assert qs.over_copy(spec, ok) == []
    bad = {"results": [{"why": ["가"]}, {"why": ["가", "나", "다", "라"]}]}
    found = qs.over_copy(spec, bad)
    assert len(found) == 2 and all("항목" in line for line in found)


def test_table_note_shows_item_range():
    spec = {**SPEC, "slots": [slot(slot="why.line", keys=["results[].why[]"], items=[2, 3])]}
    assert "항목 2~3개" in qs.table(spec)
