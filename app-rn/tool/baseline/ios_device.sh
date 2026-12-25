#!/usr/bin/env bash
# 기준 그림용 iOS 시뮬레이터를 띄우고 UDID를 출력합니다(계획 3-0-1).
# 조합은 app/tool/ios_sim.sh와 같습니다(iPhone 17 Pro, iOS 26.5). 이름만 달라 Flutter E2E용 기기의 데이터와 섞이지 않습니다.
# 사용: ios_device.sh [light|dark]. 테마를 주지 않으면 light입니다.
# BASELINE_SIMULATOR에 다른 이름을 주면 그 시뮬레이터를 만들어 씁니다.
# 종료 코드: 0 성공, 3 환경 문제.
set -euo pipefail

readonly THEME="${1:-light}"
readonly NAME="${BASELINE_SIMULATOR:-myungli-rn-baseline}"
readonly TYPE=com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro
readonly RUNTIME=com.apple.CoreSimulator.SimRuntime.iOS-26-5
fail() { echo "ios_device: $1" >&2; exit 3; }

udid="$(xcrun simctl list devices available -j | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"].get(sys.argv[1], [])
print(next((d["udid"] for d in devices if d["name"] == sys.argv[2]), ""))
' "$RUNTIME" "$NAME")"
[[ -n "$udid" ]] || udid="$(xcrun simctl create "$NAME" "$TYPE" "$RUNTIME")" || fail "시뮬레이터를 만들지 못했습니다."

xcrun simctl list devices booted | grep -qF "$udid" || xcrun simctl boot "$udid" >&2 || fail "켜지 못했습니다."
xcrun simctl bootstatus "$udid" -b >/dev/null || fail "부팅이 끝나지 않았습니다."

# 그림이 실행마다 같도록 상태 줄, 밝기, 언어, 키보드를 고정합니다.
xcrun simctl status_bar "$udid" override --time 2026-10-13T12:00:00.000Z --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularMode notSupported
xcrun simctl ui "$udid" appearance "$THEME"
xcrun simctl spawn "$udid" defaults write -g AppleLanguages -array ko-KR
xcrun simctl spawn "$udid" defaults write -g AppleLocale ko_KR
echo "$udid"
