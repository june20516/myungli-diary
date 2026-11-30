"""web 대조용 엔진 정답 사례(#1413)가 지금 엔진과 같은지, 갈리기 쉬운 표본을 담는지 본다."""

from __future__ import annotations

import importlib.util
import json
import sys
from functools import cache
from pathlib import Path
from typing import Any

import pytest

CORE_DIR = Path(__file__).resolve().parents[2]
EXPORTED = CORE_DIR / "manseryeok_cases.json"
BUILDER = CORE_DIR / "tools" / "manseryeok_cases.py"

EXPECTED_CATEGORIES = {
    "random",
    "ipchun_boundary",
    "jie_boundary",
    "zi_hour",
    "dst",
    "time_unknown",
    "lunar",
    "lunar_leap",
}


@cache
def _exported() -> dict[str, Any]:
    data: dict[str, Any] = json.loads(EXPORTED.read_text(encoding="utf-8"))
    return data


def _builder() -> Any:
    spec = importlib.util.spec_from_file_location("manseryeok_cases_builder", BUILDER)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module  # dataclass가 정의 모듈을 sys.modules에서 찾는다
    spec.loader.exec_module(module)
    return module


@pytest.mark.contract
def test_exported_json_up_to_date() -> None:
    """엔진 계산을 바꾼 뒤 `uv run python tools/manseryeok_cases.py`로 다시 만든다."""
    assert _exported() == _builder().build()


def test_every_category_present_and_ids_unique() -> None:
    births = _exported()["births"]
    assert {case["category"] for case in births} == EXPECTED_CATEGORIES
    ids = [case["id"] for case in births]
    assert len(ids) == len(set(ids))


def test_ipchun_pairs_straddle_year_change() -> None:
    """입춘 5분 전과 5분 뒤는 연주와 월주가 다르다."""
    by_id = {case["id"]: case for case in _exported()["births"]}
    pairs = [case_id.removesuffix("-before") for case_id in by_id if case_id.startswith("ipchun-")]
    for prefix in (pair for pair in pairs if pair + "-before" in by_id):
        before, after = by_id[f"{prefix}-before"], by_id[f"{prefix}-after"]
        assert before["pillars"]["year"] != after["pillars"]["year"], prefix
        assert before["pillars"]["month"] != after["pillars"]["month"], prefix


def test_time_unknown_has_no_hour() -> None:
    for case in _exported()["births"]:
        if case["input"]["time"] is None:
            assert case["pillars"]["hour"] is None
            assert "TIME_UNKNOWN" in case["notices"]


def test_known_values() -> None:
    """엔진과 무관하게 알려진 값: 2026년 丙午, 2000-01-01 戊午일, 甲에게 乙은 겁재, 庚은 편관."""
    data = _exported()
    assert {row["year"]: row["pillar"] for row in data["seun"]}[2026] == "丙午"
    assert {row["date"]: row["pillar"] for row in data["day_pillars"]}["2000-01-01"] == "戊午"
    ten_gods = {(row["day_stem"], row["other_stem"]): row["ten_god_ko"] for row in data["ten_gods"]}
    assert len(ten_gods) == 100
    assert ten_gods[("甲", "乙")] == "겁재"
    assert ten_gods[("甲", "庚")] == "편관"
    assert ten_gods[("乙", "甲")] == "겁재"
