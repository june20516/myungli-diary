#!/usr/bin/env python3
"""수집 목록(capture-list.tsv)으로 Widgetbook 그림을 차례로 찍는 Maestro 흐름 하나를 만듭니다(계획 3-0-1).

사용: make_widgetbook_flow.py <capture-list.tsv> <흐름 폴더>
그림 이름은 `<세 자리 차례>`이고, 차례와 use case의 대응은 capture-list.tsv에 있습니다.
"""

import json
import sys
from pathlib import Path


def tap(text: str) -> dict:
    """펼치는 동작. 한 곳이 어긋나도 뒤의 그림을 잃지 않게 건너뛰고, capture.sh가 경고로 알립니다."""
    return {"tapOn": {"text": text, "optional": True}}


def search_city(*after: dict) -> list[dict]:
    """도시를 검색하고, 키보드가 결과와 다음 칸을 가리지 않게 내립니다."""
    return [tap(r"도시 이름[\s\S]*"), {"inputText": "s"}, {"pressKey": "Enter"}, *after]


# 눌러야 펼쳐지는 use case. 경로의 앞부분과 찍기 전에 할 동작입니다.
OPEN_STEPS = {
    "화면-틀/sheet/": [tap(".*시트 열기")],
    "피드백/dialog/": [tap(".* 열기")],
    "피드백/toast/눌러서-보기": [tap("토스트 보이기")],
    "입력/city-search/쳐서-걸러짐": search_city(),
    "입력/city-search/loading": search_city(),
    "입력/city-search/saving": search_city(tap(r"Seoul[\s\S]*")),
}


def open_steps(path: str) -> list[dict]:
    return next((steps for prefix, steps in OPEN_STEPS.items() if path.startswith(prefix)), [])


listing, flows = map(Path, sys.argv[1:])
rows = [line.split("\t") for line in listing.read_text().splitlines()]
assert [int(row[0]) for row in rows] == list(range(len(rows)))

steps: list = [{"launchApp": {"clearState": False, "stopApp": True}}]
for index, (_, _, path) in enumerate(rows):
    current = {"id": rf"capture\.{index}"}
    steps += [
        {"extendedWaitUntil": {"visible": current, "timeout": 20000}},
        *open_steps(path),
        {"waitForAnimationToEnd": {"timeout": 500}},
        {"takeScreenshot": f"{index:03}"},
        {"tapOn": {**current, "retryTapIfNoChange": False, "waitToSettleTimeoutMs": 200}},
    ]

flows.mkdir(parents=True, exist_ok=True)
body = "".join(f"- {json.dumps(step, ensure_ascii=False)}\n" for step in steps)
(flows / "widgetbook.yaml").write_text(f"appId: app.myungli.capture\nname: widgetbook\n---\n{body}")
print(f"그림 {len(rows)}장")
