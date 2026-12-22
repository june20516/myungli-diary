#!/usr/bin/env bash
# 만든 Maestro 흐름을 기기 하나에서 돌려 그림을 모읍니다(계획 3-0-1).
#
#   capture.sh <기기 id> <흐름 폴더> <그림 폴더>
#
# 흐름마다 `<이름>.png`가 그림 폴더에 남습니다. 종료 코드는 Maestro의 것입니다(0 모두 통과).
set -uo pipefail

device="$1" flows="$2" shots="$3"
export PATH="$HOME/.maestro/bin:${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true

run="$(mktemp -d "${TMPDIR:-/tmp}/baseline-run.XXXXXX")"
mkdir -p "$shots"
started=$(date +%s)
maestro --device "$device" test --test-output-dir "$run" "$flows" > "$run/maestro.log" 2>&1
code=$?
find "$run" -path '*/takeScreenshot/*.png' -exec cp {} "$shots/" \;
grep -E '^\[(Failed|Passed)\]|Flows (Passed|Failed)' "$run/maestro.log" | grep -v '^\[Passed\]'
# 건너뛴 동작이 있으면 그 그림은 눈으로 확인해야 합니다.
find "$run" -name commands.json -exec grep -ho '"status" *: *"\(WARNED\|SKIPPED\)"' {} + | sort | uniq -c
echo "종료 코드 $code, $(( $(date +%s) - started ))초, 기록 $run"
exit "$code"
