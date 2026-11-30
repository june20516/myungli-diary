"""WB2 셀프 테스트 원고(social/) 테스트(#1416)."""

import json
from pathlib import Path

from mlw import paths
from mlw.social import (
    RULE_BAD_NAME,
    RULE_FRIEND,
    RULE_PUNCT,
    RULE_UNKNOWN_KEY,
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
