"""WB2 셀프 테스트 원고(social/) 테스트(#1416)."""

import json
from pathlib import Path

from mlw import paths
from mlw.social import (
    RULE_BAD_NAME,
    RULE_FRIEND,
    RULE_GRID,
    RULE_MATE,
    RULE_PAIR_LINE,
    RULE_PAIRS,
    RULE_PUNCT,
    RULE_UNKNOWN_KEY,
    RULE_WEAVE,
    RULE_WHY_COUNT,
    load_social,
    render_social,
    render_social_files,
    social_findings,
)


def result(result_id: str, why: list[str], friends: list[str]) -> dict[str, object]:
    return {
        "id": result_id,
        "name": result_id,
        "scene": "장면",
        "why": why,
        "step": "첫걸음",
        "friends": [{"with": other, "line": "짝"} for other in friends],
    }


def doc(results: list[dict[str, object]]) -> dict[str, object]:
    return {
        "results": results,
        "questions": [{"text": "문항", "options": [{"text": "답", "map": "레저 2 / 밖 1"}]}],
        "ui": {"title": "제목"},
    }


GOOD = doc([result("a", ["하나", "둘"], ["b"]), result("b", ["하나", "둘", "셋"], ["a"])])
PATH = Path("social/test.ko.yaml")


def rules_of(findings: list[object]) -> list[str]:
    return [finding.rule_id for finding in findings]  # type: ignore[attr-defined]


def test_good_doc_has_no_findings() -> None:
    assert social_findings(PATH, GOOD) == []


def test_forbidden_punctuation_anywhere_is_error() -> None:
    bad = doc([result("a", ["하나—둘", "셋"], [])])
    bad["ui"] = {"title": "제목·부제", "note": "1–2"}
    findings = social_findings(PATH, bad)
    assert rules_of(findings) == [RULE_PUNCT, RULE_PUNCT, RULE_PUNCT]
    assert all(finding.severity == "error" for finding in findings)
    assert "results[0].why[0]" in findings[0].message


def test_why_must_have_two_or_three_lines() -> None:
    findings = social_findings(PATH, doc([result("a", ["하나"], []), result("b", ["1", "2", "3", "4"], [])]))
    assert rules_of(findings) == [RULE_WHY_COUNT, RULE_WHY_COUNT]


def test_friend_must_point_to_other_existing_result() -> None:
    findings = social_findings(PATH, doc([result("a", ["1", "2"], ["a", "zzz"])]))
    assert rules_of(findings) == [RULE_FRIEND, RULE_FRIEND]


def test_flow_mapping_comma_split_is_caught(tmp_path: Path) -> None:
    path = tmp_path / "t.ko.yaml"
    path.write_text(
        "results:\n"
        "  - {id: a, name: a, scene: s, why: [x, y], step: s, friends: [{with: b, line: 짝, 둘}]}\n"
        "  - {id: b, name: b, scene: s, why: [x, y], step: s, friends: []}\n"
        "questions:\n  - text: 문항\n    options:\n      - {text: 차 한 잔, 자리는 창가, map: 아트(공예) 1, 식음 1 / 마음}\n",
        encoding="utf-8",
    )
    findings = social_findings(path, load_social(tmp_path)[path])
    assert set(rules_of(findings)) == {RULE_UNKNOWN_KEY}
    messages = " ".join(finding.message for finding in findings)
    assert "questions[0].options[0]" in messages and "results[0].friends[0]" in messages


def test_unknown_key_at_result_level() -> None:
    bad = doc([result("a", ["1", "2"], [])])
    bad["results"][0]["extra"] = "x"  # type: ignore[index]
    assert rules_of(social_findings(PATH, bad)) == [RULE_UNKNOWN_KEY]


def test_render_drops_review_only_map_and_keeps_order() -> None:
    page = json.loads(render_social(GOOD))
    assert list(page) == ["results", "questions", "ui"]
    assert page["questions"][0]["options"] == [{"text": "답"}]
    assert page["results"][1]["why"] == ["하나", "둘", "셋"]
    assert render_social(GOOD).endswith("}\n")


def test_render_files_names_by_test_and_lang(tmp_path: Path) -> None:
    (tmp_path / "test.ko.yaml").write_text("ui: {title: 제목}\n", encoding="utf-8")
    files = render_social_files(load_social(tmp_path))
    assert list(files) == ["social/test/ko.json"]


def test_file_without_lang_is_reported(tmp_path: Path) -> None:
    (tmp_path / "test.yaml").write_text("ui: {title: 제목}\n", encoding="utf-8")
    docs = load_social(tmp_path)
    assert rules_of(social_findings(tmp_path / "test.yaml", docs[tmp_path / "test.yaml"])) == [RULE_BAD_NAME]
    assert render_social_files(docs) == {}


def test_repo_social_manuscripts_are_clean() -> None:
    docs = load_social(paths.SOCIAL_DIR)
    assert docs, "social 원고가 없습니다"
    assert [finding for path, data in docs.items() for finding in social_findings(path, data)] == []


def with_pairs(lines: dict[tuple[str, str], str] | None = None) -> dict[str, object]:
    """결과 a, b와 쌍 셋(aa, ab, bb)입니다. lines로 줄을 바꿉니다."""
    data = doc([result("a", ["1", "2"], ["b"]), result("b", ["1", "2"], ["a"])])
    keys = [("a", "a"), ("a", "b"), ("b", "b")]
    data["pairs"] = [
        {"a": x, "b": y, "case": "5" if x == y else "12", "line": (lines or {}).get((x, y), f"{x}와 {y}로 해요.")}
        for x, y in keys
    ]
    return data


def test_complete_pairs_have_no_findings() -> None:
    assert social_findings(PATH, with_pairs()) == []


def test_missing_or_duplicate_pair_is_error() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[2] = dict(pairs[1])
    findings = social_findings(PATH, data)
    assert rules_of(findings) == [RULE_PAIRS, RULE_PAIRS]
    messages = " ".join(finding.message for finding in findings)
    assert "b|b" in messages and "a|b" in messages


def test_pair_out_of_result_order_is_error() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[1] = {**pairs[1], "a": "b", "b": "a"}
    assert RULE_PAIRS in rules_of(social_findings(PATH, data))


def test_pair_line_over_40_chars_is_error() -> None:
    findings = social_findings(PATH, with_pairs({("a", "b"): "가" * 41}))
    assert rules_of(findings) == [RULE_PAIR_LINE]


def test_pair_line_of_40_chars_is_ok() -> None:
    assert social_findings(PATH, with_pairs({("a", "b"): "가" * 40})) == []


def test_pair_line_must_not_mention_match_score() -> None:
    findings = social_findings(PATH, with_pairs({("a", "b"): "궁합 좋은 둘이 해요.", ("b", "b"): "99%예요."}))
    assert rules_of(findings) == [RULE_PAIR_LINE, RULE_PAIR_LINE]


def test_pair_case_must_be_known() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[1] = {**pairs[1], "case": "17"}
    assert rules_of(social_findings(PATH, data)) == [RULE_PAIRS]


def test_same_result_case_only_for_same_pair() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[1] = {**pairs[1], "case": "5"}
    findings = social_findings(PATH, data)
    assert rules_of(findings) == [RULE_PAIRS]
    assert "a|b" in findings[0].message


def test_same_pair_must_use_same_result_case() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[0] = {**pairs[0], "case": "2"}
    findings = social_findings(PATH, data)
    assert rules_of(findings) == [RULE_PAIRS]
    assert "a|a" in findings[0].message


def test_pair_unknown_key_is_error() -> None:
    data = with_pairs()
    pairs = data["pairs"]
    assert isinstance(pairs, list)
    pairs[0] = {**pairs[0], "idea": "씨앗"}
    assert rules_of(social_findings(PATH, data)) == [RULE_UNKNOWN_KEY]


def test_render_keeps_pairs() -> None:
    page = json.loads(render_social(with_pairs()))
    assert page["pairs"][1] == {"a": "a", "b": "b", "case": "12", "line": "a와 b로 해요."}


# 신년 목표(WB2-2, #1470): 결과 = 대상 × 실천 스타일, 메이트, 같이 하기(1위 + 2위 대상 쌍)
def grid(targets: list[str], ways: list[str]) -> dict[str, object]:
    """대상 × 스타일 결과가 모두 있고, 메이트는 같은 스타일의 다른 결과, 같이 하기는 모든 순서쌍인 원고입니다."""
    results = [
        {
            "id": f"{t}-{w}",
            "target": t,
            "way": w,
            "name": f"{t} {w}",
            "scene": "장면",
            "first": "첫걸음",
            "mates": [f"{o}-{w}" for o in targets if o != t][:2],
        }
        for t in targets
        for w in ways
    ]
    return {
        "targets": [{"id": t, "name": t} for t in targets],
        "ways": [{"id": w, "name": w, "style": "설명"} for w in ways],
        "results": results,
        "weave": [{"main": a, "side": b, "line": f"{a} 하며 {b}"} for a in targets for b in targets if a != b],
        "ui": {"title": "제목"},
    }


GRID = grid(["body", "money", "mind"], ["easy", "crew"])


def test_complete_grid_has_no_findings() -> None:
    assert social_findings(PATH, GRID) == []


def test_mate_must_point_to_other_existing_result() -> None:
    bad = grid(["body", "money", "mind"], ["easy", "crew"])
    bad["results"][0]["mates"] = ["body-easy", "nope"]  # type: ignore[index]
    assert rules_of(social_findings(PATH, bad)) == [RULE_MATE, RULE_MATE]


def test_grid_result_id_and_coverage() -> None:
    bad = grid(["body", "money", "mind"], ["easy", "crew"])
    results = bad["results"]  # type: ignore[assignment]
    results[1]["id"] = "body-wrong"  # type: ignore[index]
    del results[-1]  # type: ignore[attr-defined]
    findings = social_findings(PATH, bad)
    assert set(rules_of(findings)) == {RULE_GRID, RULE_MATE}
    messages = " ".join(f.message for f in findings if f.rule_id == RULE_GRID)
    assert "body-wrong" in messages and "mind-crew" in messages


def test_weave_must_cover_each_ordered_pair_once() -> None:
    bad = grid(["body", "money", "mind"], ["easy", "crew"])
    weave = bad["weave"]  # type: ignore[assignment]
    weave.append({"main": "body", "side": "body", "line": "같음"})  # type: ignore[attr-defined]
    weave.append(dict(weave[0]))  # type: ignore[index, attr-defined]
    del weave[1]  # type: ignore[attr-defined]
    findings = social_findings(PATH, bad)
    assert rules_of(findings) == [RULE_WEAVE, RULE_WEAVE, RULE_WEAVE]


def test_grid_section_unknown_key_is_error() -> None:
    bad = grid(["body", "money"], ["easy"])
    bad["ways"][0]["extra"] = "x"  # type: ignore[index]
    bad["weave"][0]["note"] = "x"  # type: ignore[index]
    assert rules_of(social_findings(PATH, bad)) == [RULE_UNKNOWN_KEY, RULE_UNKNOWN_KEY]
