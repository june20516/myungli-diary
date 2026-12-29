#!/usr/bin/env bash
# 바뀐 파일 목록(표준 입력, 저장소 루트 기준)이 흐름 시험(`test/flows`)의 결과를 바꿀 수 있으면 true, 아니면 false를 출력합니다.
#
# Jest의 `--findRelatedTests`는 쓰지 않습니다. 흐름 시험은 화면 파일을 실행 중에 폴더에서 불러오므로 Jest가 그
# 의존을 몰라, 화면을 바꿔도 흐름 시험을 고르지 않습니다. 그래서 상관없는 것이 분명한 자리만 뺍니다.
set -euo pipefail

unrelated='\.md$|^app-rn/(docs|tool|\.maestro)/|^app-rn/test/(config|contract|core|design|dev|features|fixtures|shell|storybook|tool)/'
related=$(grep -E '^app-rn/|^\.github/workflows/app-rn\.yml$' | grep -vE "$unrelated" || true)
if [ -n "$related" ]; then echo true; else echo false; fi
