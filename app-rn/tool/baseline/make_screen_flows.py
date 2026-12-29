#!/usr/bin/env python3
"""사례표(screen_cases.py)로 사례마다 Maestro 흐름 파일을 만듭니다(계획 3-0-1).

사용: make_screen_flows.py <흐름 폴더> [rn] [사례 이름 조각...]
`rn`을 주면 RN 개발용 앱(fake 모드)의 흐름을 만듭니다. Metro 주소는 METRO 환경 변수(생략하면 47391)입니다.
그림은 `maestro test --test-output-dir <폴더>`가 정한 곳에 사례 이름으로 남습니다.
"""

import json
import os
import shutil
import sys
from pathlib import Path
from urllib.parse import quote, urlencode

from screen_cases import CASES, Case, Step

APP_ID = "app.myungli.diary"
RN_SCHEME = "exp+myungli-diary"


def start_flutter(case: Case) -> list[Step]:
    return [
        {"launchApp": {"clearState": False, "stopApp": True}},
        {"extendedWaitUntil": {"visible": {"id": "capture.command"}, "timeout": 40000}},
        {"tapOn": {"id": "capture.command"}},
        {"inputText": case.command},
        {"tapOn": {"id": "capture.start"}},
    ]


def start_rn(case: Case) -> list[Step]:
    """앱을 새로 불러와 시나리오 링크로 시작합니다. Flutter 수집처럼 언어를 적지 않으면 한국어입니다."""
    values = {"locale": "ko-KR", **dict(part.split("=", 1) for part in case.command.split())}
    scenario = values.pop("scenario")
    if values["locale"] == "scenario":
        del values["locale"]
    metro = quote(os.environ.get("METRO", "http://localhost:47391"), safe="")
    return [
        # 켜져 있는 앱을 다시 열면 Android의 개발용 launcher가 가끔 죽습니다(.maestro/support/start-scenario.yaml).
        {"runFlow": {"when": {"platform": "Android"}, "commands": ["stopApp"]}},
        {"openLink": f"{RN_SCHEME}://expo-development-client/?url={metro}"},
        {"extendedWaitUntil": {"visible": {"id": "scenario-idle"}, "timeout": 90000}},
        {"openLink": f"{RN_SCHEME}://scenario/{scenario}?{urlencode(values)}"},
        *wait_for_splash(case),
    ]


def wait_for_splash(case: Case) -> list[Step]:
    """시작 표지 아래의 화면 id는 표지가 걷히기 전에도 보입니다. 내 정보를 붙들어 둔 사례는 표지가 걷히지 않습니다."""
    if "hold=GET:/v1/me" in case.command.split():
        return []
    return [{"extendedWaitUntil": {"visible": {"id": "scenario-shown"}, "timeout": 40000}}]


def flow_of(case: Case, is_rn: bool) -> str:
    steps = [
        *(start_rn(case) if is_rn else start_flutter(case)),
        {"extendedWaitUntil": {"visible": {"id": case.arrive}, "timeout": 40000}},
        *case.steps,
        {"waitForAnimationToEnd": {"timeout": 1500}},
        {"takeScreenshot": case.name},
    ]
    # JSON은 YAML의 부분집합이라 한 줄에 명령 하나씩 그대로 씁니다.
    body = "".join(f"- {json.dumps(step, ensure_ascii=False)}\n" for step in steps)
    return f"appId: {APP_ID}\nname: {case.name}\n---\n{body}"


def main() -> None:
    flows, *wanted = sys.argv[1:]
    is_rn = wanted[:1] == ["rn"]
    if is_rn:
        wanted = wanted[1:]
    names = [case.name for case in CASES]
    assert len(names) == len(set(names)), "사례 이름이 겹칩니다"
    chosen = [case for case in CASES if not wanted or any(part in case.name for part in wanted)]
    shutil.rmtree(flows, ignore_errors=True)
    Path(flows).mkdir(parents=True)
    for case in chosen:
        (Path(flows) / f"{case.name}.yaml").write_text(flow_of(case, is_rn))
    print(f"흐름 {len(chosen)}개")


if __name__ == "__main__":
    main()
