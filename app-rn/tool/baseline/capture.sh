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
# Android 자판이 한글 상태면 흐름이 치는 영문이 한글로 들어갑니다. 찍는 동안 자판 앱을 꺼 글자를 그대로 넣습니다.
# `ime disable`만으로는 다음 입력 칸에서 시스템이 자판을 다시 켭니다.
if [[ "$device" == emulator-* ]]; then
  ime=com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME
  keyboard="${ime%%/*}"
  adb -s "$device" shell pm disable-user --user 0 "$keyboard" > /dev/null
  # 켠 자판은 잠시 뒤에야 시스템 목록에 오릅니다.
  trap 'adb -s "$device" shell "pm enable $keyboard; for i in 1 2 3 4 5 6 7 8 9 10; do ime enable $ime && ime set $ime && break; sleep 1; done" > /dev/null 2>&1' EXIT
fi
started=$(date +%s)
maestro --device "$device" test --test-output-dir "$run" "$flows" > "$run/maestro.log" 2>&1
code=$?
find "$run" -path '*/takeScreenshot/[0-9a-z]*.png' ! -name 'step-*' -exec cp {} "$shots/" \;
grep -E '^\[(Failed|Passed)\]|Flows (Passed|Failed)' "$run/maestro.log" | grep -v '^\[Passed\]'
# 건너뛴 동작이 있으면 그 그림은 눈으로 확인해야 합니다.
find "$run" -name commands.json -exec grep -ho '"status" *: *"\(WARNED\|SKIPPED\)"' {} + | sort | uniq -c
echo "종료 코드 $code, $(( $(date +%s) - started ))초, 기록 $run"
exit "$code"
