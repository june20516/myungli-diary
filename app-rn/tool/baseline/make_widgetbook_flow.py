#!/usr/bin/env python3
"""수집 목록(capture-list.tsv)으로 Widgetbook 그림을 차례로 찍는 Maestro 흐름 하나를 만듭니다(계획 3-0-1).

사용: make_widgetbook_flow.py <capture-list.tsv> <흐름 폴더> [rn] [시작 번호 | 번호,번호,...]
`rn`이면 RN 앱의 카탈로그(`npm run storybook:capture`)를 찍습니다. 앱은 미리 열어 둡니다.
시작 번호를 주면 그 번호부터 이어 찍습니다. 도중에 멈췄을 때 씁니다(Flutter 앱은 그 번호가 떠 있어야 합니다).
번호를 쉼표로 이으면 그 그림만 찍습니다(Flutter 앱은 같은 번호를 `CAPTURE_ONLY`로 넣어 빌드해야 합니다).
그림 이름은 `<세 자리 차례>`이고, 차례와 use case의 대응은 capture-list.tsv에 있습니다.
"""

import json
import sys
from pathlib import Path


def tap(text: str) -> dict:
    """펼치는 동작. 한 곳이 어긋나도 뒤의 그림을 잃지 않게 건너뛰고, capture.sh가 경고로 알립니다."""
    return {"tapOn": {"text": text, "optional": True}}


listing, flows = map(Path, sys.argv[1:3])
options = sys.argv[3:]
is_rn = "rn" in options


def search_city(*after: dict) -> list[dict]:
    """도시를 검색하고, 키보드가 결과와 다음 칸을 가리지 않게 내립니다."""
    # 찍는 동안에는 Android 자판 앱을 끕니다. 그때 완료 키를 보내면 RN 앱은 초점이 입력 칸에 남아 빈 곳을 누릅니다.
    finish = {"tapOn": {"point": "50%,45%"}} if is_rn else {"pressKey": "Enter"}
    return [tap(r"도시 이름[\s\S]*"), {"inputText": "s"}, finish, *after]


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


# RN 앱에 아직 없는 컴포넌트. storybook/capture.tsx도 같은 번호를 건너뜁니다.
NOT_IN_RN = "문장/explain-sheet"

chosen = next(({int(number) for number in option.split(",")} for option in options if "," in option), None)
start = next((int(option) for option in options if option.isdigit()), 0)
rows = [line.split("\t") for line in listing.read_text().splitlines()]
assert [int(row[0]) for row in rows] == list(range(len(rows)))

steps: list = [] if is_rn or start else [{"launchApp": {"clearState": False, "stopApp": True}}]
for index, (_, _, path) in enumerate(rows):
    if chosen is not None and index not in chosen:
        continue
    if index < start or (is_rn and path.startswith(NOT_IN_RN)):
        continue
    current = {"id": rf"capture\.{index}"}
    show = [{"extendedWaitUntil": {"visible": current, "timeout": 20000}}]
    shoot = [*open_steps(path), {"waitForAnimationToEnd": {"timeout": 500}}, {"takeScreenshot": f"{index:03}"}]
    if is_rn:
        # 누름은 Mac이 바쁠 때 가끔 사라집니다. 링크는 번호를 바로 정하므로 어느 번호에서든 이어 찍을 수 있습니다.
        steps += [{"openLink": f"exp+myungli-diary://capture/{index}"}, *show, *shoot]
    else:
        # 화면이 그대로면 Maestro가 다시 누릅니다.
        next_shot = {"tapOn": {**current, "retryTapIfNoChange": True, "waitToSettleTimeoutMs": 200}}
        steps += [*show, *shoot, next_shot]

flows.mkdir(parents=True, exist_ok=True)
body = "".join(f"- {json.dumps(step, ensure_ascii=False)}\n" for step in steps)
(flows / "widgetbook.yaml").write_text(f"appId: {'app.myungli.diary' if is_rn else 'app.myungli.capture'}\nname: widgetbook\n---\n{body}")
print(f"그림 {sum('takeScreenshot' in step for step in steps)}장")
