#!/usr/bin/env python3
"""수집 목록(capture-list.tsv)으로 Widgetbook 그림을 차례로 찍는 Maestro 흐름 하나를 만듭니다(계획 3-0-1).

사용: make_widgetbook_flow.py <capture-list.tsv> <흐름 폴더>
그림 이름은 `<세 자리 차례>`이고, 차례와 use case의 대응은 capture-list.tsv에 있습니다.
"""

import json
import sys
from pathlib import Path

listing, flows = map(Path, sys.argv[1:])
indexes = [int(line.split("\t")[0]) for line in listing.read_text().splitlines()]
assert indexes == list(range(len(indexes)))

steps: list = [{"launchApp": {"clearState": False, "stopApp": True}}]
for index in indexes:
    current = {"id": rf"capture\.{index}"}
    steps += [
        {"extendedWaitUntil": {"visible": current, "timeout": 20000}},
        {"waitForAnimationToEnd": {"timeout": 500}},
        {"takeScreenshot": f"{index:03}"},
        {"tapOn": {**current, "retryTapIfNoChange": False, "waitToSettleTimeoutMs": 200}},
    ]

flows.mkdir(parents=True, exist_ok=True)
body = "".join(f"- {json.dumps(step, ensure_ascii=False)}\n" for step in steps)
(flows / "widgetbook.yaml").write_text(f"appId: app.myungli.capture\nname: widgetbook\n---\n{body}")
print(f"그림 {len(indexes)}장")
