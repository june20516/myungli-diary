#!/usr/bin/env python3
"""사례표(screen_cases.py)로 사례마다 Maestro 흐름 파일을 만듭니다(계획 3-0-1).

사용: make_screen_flows.py <흐름 폴더> [사례 이름 조각...]
그림은 `maestro test --test-output-dir <폴더>`가 정한 곳에 사례 이름으로 남습니다.
"""

import json
import shutil
import sys
from pathlib import Path

from screen_cases import CASES, Case

APP_ID = "app.myungli.diary"


def flow_of(case: Case) -> str:
    steps = [
        {"launchApp": {"clearState": False, "stopApp": True}},
        {"extendedWaitUntil": {"visible": {"id": "capture.command"}, "timeout": 40000}},
        {"tapOn": {"id": "capture.command"}},
        {"inputText": case.command},
        {"tapOn": {"id": "capture.start"}},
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
    names = [case.name for case in CASES]
    assert len(names) == len(set(names)), "사례 이름이 겹칩니다"
    chosen = [case for case in CASES if not wanted or any(part in case.name for part in wanted)]
    shutil.rmtree(flows, ignore_errors=True)
    Path(flows).mkdir(parents=True)
    for case in chosen:
        (Path(flows) / f"{case.name}.yaml").write_text(flow_of(case))
    print(f"흐름 {len(chosen)}개")


if __name__ == "__main__":
    main()
