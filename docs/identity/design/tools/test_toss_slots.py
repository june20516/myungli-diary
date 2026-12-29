import copy

import pytest

import toss_slots as tool


@pytest.fixture
def files():
    return copy.deepcopy(tool.load("slots.json")), copy.deepcopy(tool.load("screens.json"))


def test_files_are_valid_and_generated_values_match(files):
    spec, ia = files
    assert tool.errors(spec, ia) == []
    assert (tool.TOSS / "slots.json").read_text(encoding="utf-8") == tool.dump(tool.with_limits(spec))
    assert (tool.TOSS / "slots.md").read_text(encoding="utf-8") == tool.table(tool.with_limits(spec), ia)


def test_limit_counts_lines_and_takes_out_the_longest_fill(files):
    spec, _ = files
    slot = {"slot": "x", "type": "toss.hero", "inset": 40, "lines": 2, "fill": {"name": 10}}
    # 280 / (30 x 0.917) = 10.18자, 두 줄 20자, 이름 10자를 빼면 10자
    limits = tool.with_limits({**spec, "slots": [slot]})["slots"][0]
    assert limits["cap"] == [20, 24]
    assert limits["max"] == 10


def test_slot_missing_on_either_side_is_reported(files):
    spec, ia = files
    removed = spec["slots"].pop()["slot"]
    assert f"{removed}: screens.json에만 있음" in tool.errors(spec, ia)
    ia["screens"][-1]["slots"].clear()
    assert any(problem.endswith("slots.json에만 있음") for problem in tool.errors(spec, ia))


def test_unknown_state_and_unreachable_screen_are_reported(files):
    spec, ia = files
    spec["slots"][0]["states"] = ["nowhere"]
    for screen in ia["screens"]:
        screen["exits"] = [exit_ for exit_ in screen["exits"] if exit_["to"] != "toss-city"]
    problems = tool.errors(spec, ia)
    assert any("모르는 상태" in problem for problem in problems)
    assert "toss-city: 들어오는 길이 없음" in problems
