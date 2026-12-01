"""결과 쌍 검토 페이지 데이터 도구(pair_review/build.py)."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
from types import ModuleType

import pytest

BUILD = Path(__file__).resolve().parents[1] / "pair_review" / "build.py"


def load_build() -> ModuleType:
    spec = importlib.util.spec_from_file_location("pair_review_build", BUILD)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


build = load_build()


def source(tmp_path: Path) -> Path:
    """결과 셋(종족 예시)과 쌍 6개. 범주 이름 키(races)를 쓰는 브리프 재료 꼴."""
    races = [{"id": "elf", "name": "엘프"}, {"id": "dwarf", "name": "드워프"}, {"id": "orc", "name": "오크"}]
    ids = [r["id"] for r in races]
    pairs = [{"a": a, "b": b, "case": "1", "idea": f"{a}+{b}"} for n, a in enumerate(ids) for b in ids[n:]]
    path = tmp_path / "materials.json"
    path.write_text(json.dumps({"races": races, "cases": {"1": "닮은 점: 설명"}, "pairs": pairs}), "utf-8")
    return path


def run(args: list[str]) -> int:
    code: int = build.main(args)
    return code


def test_init_groups_sections_by_first_result(tmp_path: Path) -> None:
    out = tmp_path / "data.json"
    run(["init", str(source(tmp_path)), "--section-size", "3", "--item-label", "종족", "--out", str(out)])
    data = json.loads(out.read_text("utf-8"))
    assert [(r["label"], r["size"]) for r in data["rounds"]] == [("엘프~엘프", 3), ("드워프~오크", 3)]
    assert data["itemLabel"] == "종족"
    assert data["pairs"][0]["caseName"] == "닮은 점"
    assert data["pairs"][0]["idea"] == "elf+elf"
    assert [p["round"] for p in data["pairs"]] == [1, 1, 1, 2, 2, 2]


def test_apply_keeps_previous_line_and_note(tmp_path: Path) -> None:
    data_path = tmp_path / "data.json"
    run(["init", str(source(tmp_path)), "--out", str(data_path)])
    first = tmp_path / "first.json"
    first.write_text(json.dumps([{"i": 0, "line": "숲길을 같이 걸어요."}]), "utf-8")
    run(["apply", str(data_path), str(first), "--out", str(data_path)])
    overlay = tmp_path / "overlay.json"
    overlay.write_text(json.dumps([{"i": 0, "line": "숲길 끝에서 활을 쏴 봐요.", "prev": {"kind": "note", "note": "밋밋"}}]))
    out = tmp_path / "next.json"
    code = run(["apply", str(data_path), str(overlay), "--collection", "pairs-r2", "--status", "1=검토 끝",
                "--out", str(out)])
    data = json.loads(out.read_text("utf-8"))
    assert code == 0
    assert data["pairs"][0]["prev"] == {"line": "숲길을 같이 걸어요.", "kind": "note", "note": "밋밋"}
    assert data["collection"] == "pairs-r2"
    assert data["rounds"][0]["status"] == "검토 끝"


def test_apply_rejects_unknown_prev_kind(tmp_path: Path) -> None:
    data_path = tmp_path / "data.json"
    run(["init", str(source(tmp_path)), "--out", str(data_path)])
    overlay = tmp_path / "overlay.json"
    overlay.write_text(json.dumps([{"i": 0, "line": "가.", "prev": {"kind": "oops"}}]), "utf-8")
    with pytest.raises(SystemExit):
        run(["apply", str(data_path), str(overlay), "--out", str(tmp_path / "x.json")])


def test_problems_flag_length_banned_score_ending_and_duplicates() -> None:
    long_line = "가" * 37 + "."
    data = {"maxLen": 36, "pairs": [{"line": long_line}, {"line": "숲·길."}, {"line": "궁합 좋아요."},
                                    {"line": "끝이 없음"}, {"line": "같아요."}, {"line": "같아요."}, {"line": ""}]}
    found = build.problems(data, ("궁합",))
    assert found == ["0: 38자 > 36", "1: 금지 글자(D93)", "2: 점수 말", "3: 끝 문장부호", "같은 줄: 같아요."]


def test_export_writes_brief_return_format(tmp_path: Path) -> None:
    data_path = tmp_path / "data.json"
    run(["init", str(source(tmp_path)), "--out", str(data_path)])
    data = json.loads(data_path.read_text("utf-8"))
    for n, p in enumerate(data["pairs"]):
        p["line"] = f"{n}번째 줄이에요."
    data_path.write_text(json.dumps(data, ensure_ascii=False), "utf-8")
    out = tmp_path / "pairs.json"
    assert run(["export", str(data_path), "--out", str(out)]) == 0
    pairs = json.loads(out.read_text("utf-8"))["pairs"]
    assert pairs[1] == {"a": "elf", "b": "dwarf", "case": "1", "line": "1번째 줄이에요."}
