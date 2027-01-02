"""토스판의 열두 달 판(web/toss/board/board.js): 날짜가 빠지거나 다른 달에 놓이지 않는지 봅니다."""
import json
import pathlib
import re
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[4]
BOARD = ROOT / "docs/identity/design/web/toss/board/board.js"
SAMPLES = sorted((ROOT / "server/api/examples").glob("new-year-report-*.json"))
SCRIPT = """
const board = await import(process.argv[1]);
const [name, ...args] = JSON.parse(process.argv[2]);
console.log(JSON.stringify(board[name](...args)));
"""
pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="node가 없음")


def call(name: str, *args):
    command = ["node", "--input-type=module", "-e", SCRIPT, BOARD.as_uri(), json.dumps([name, *args])]
    return json.loads(subprocess.run(command, capture_output=True, text=True, check=True).stdout)


def pieces(months: list[dict], key: str) -> list[dict]:
    return next(month["pieces"] for month in months if month["key"] == key)


def test_shared_code_runs_on_the_oldest_supported_browser():
    """web이 그대로 불러오는 파일입니다. 아래 기능은 토스판의 지원 범위(chrome107)보다 늦게 나왔습니다."""
    too_new = re.compile(r"\.(toSorted|toReversed|toSpliced|with)\(|(Object|Map)\.groupBy\(")
    shared = sorted((ROOT / "docs/identity/design/web/toss").rglob("*.js"))
    assert BOARD in shared
    assert [path.name for path in shared if too_new.search(path.read_text())] == []


def test_neighbouring_days_make_one_run():
    assert call("runsOf", ["2027-03-01", "2027-02-28", "2027-03-05"]) == [
        {"start": "2027-02-28", "end": "2027-03-01"}, {"start": "2027-03-05", "end": "2027-03-05"}]


def test_a_long_run_is_cut_at_each_month():
    months = call("boardOf", "2027-02-04", [{"id": "a", "runs": [{"start": "2027-06-06", "end": "2027-08-01"}]}])
    assert [(pieces(months, key)[0]["shape"], pieces(months, key)[0]["days"]) for key in ("2027-06", "2027-07", "2027-08")] == [
        ("from", "6"), ("through", ""), ("to", "1")]
    assert pieces(months, "2027-05") == pieces(months, "2027-09") == []


def test_same_day_gathers_every_name():
    runs = [{"start": "2027-10-24", "end": "2027-10-24"}]
    months = call("boardOf", "2027-02-04", [{"id": "best", "runs": runs}, {"id": "tag-0", "runs": runs}])
    (piece,) = pieces(months, "2027-10")
    assert piece["ids"] == ["best", "tag-0"] and piece["weekdays"] == [{"name": "일", "weekend": True}]


@pytest.mark.parametrize(("start", "first", "gone"), [("2027-02-04", "2027-02", 0), ("2027-07-01", "2027-05", 2), ("2027-11-15", "2027-11", 0), ("2028-01-20", "2027-11", 2)])
def test_late_reports_start_at_the_row_of_their_month(start, first, gone):
    months = call("monthsFrom", start, [])
    assert months[0]["key"] == first and len(months) % 3 == 0
    assert sum(month["gone"] for month in months) == gone


def test_the_last_four_days_get_a_cell_only_when_needed():
    assert call("monthsFrom", "2027-02-04", [])[-1]["key"] == "2028-01"
    assert call("monthsFrom", "2027-02-04", [{"start": "2028-02-02", "end": "2028-02-02"}])[-1]["key"] == "2028-02"


def rows_drawn(*dates: str) -> list[str]:
    months = call("boardOf", "2027-02-04", [{"id": "a", "runs": [{"start": date, "end": date} for date in dates]}])
    return [month["key"] for month in call("rowsBetween", months)]


def test_rows_between_the_first_and_last_day_are_kept():
    """가운데 줄을 빼면 4월 다음에 8월이 나와 달이 빠진 것으로 읽힙니다(AQ12-R13)."""
    drawn = rows_drawn("2027-04-20", "2027-10-17", "2028-01-15")
    assert len(drawn) == 12 and drawn[0] == "2027-02" and drawn[-1] == "2028-01"


def test_rows_outside_the_days_are_dropped():
    assert rows_drawn("2027-10-24") == ["2027-08", "2027-09", "2027-10"]
    assert rows_drawn() == []


@pytest.mark.parametrize("path", SAMPLES, ids=lambda path: path.stem)
def test_every_day_of_the_samples_is_on_the_board(path):
    report = json.loads(path.read_text(encoding="utf-8"))
    report = report.get("newYear", report)
    for tag in report["tags"]:
        days = tag.get("allDates") or []
        if not days:
            continue
        runs = call("runsOf", days)
        placed = [piece for month in call("boardOf", days[0], [{"id": "tag", "runs": runs}]) for piece in month["pieces"]]
        assert sum(piece["length"] for piece in placed if piece["shape"] in ("whole", "from")) == len(days)
