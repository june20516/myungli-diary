#!/usr/bin/env bash
# Patrol iOS E2E용 simulator를 고정 조합으로 띄우고 UDID를 출력합니다. CI(app.yml e2e-ios-sim)와 로컬이 같이 씁니다.
#
#   udid="$(tool/ios_sim.sh)"
#   patrol test -d "$udid" -t patrol_test --dart-define-from-file=config/auth.json --dart-define=API_MODE=fake \
#     --test-server-port 47281 --app-server-port 47282
#
# 조합(D155 ⑥, #1658): iPhone 17 Pro, iOS 26.5. GitHub `macos-26` runner(Xcode 26.6)와 로컬에 모두 있는 runtime입니다.
# 바꿀 때는 이 두 값과 app/README.md, app/CLAUDE.md의 조합 표기를 함께 고칩니다.
# 이 이름(`myungli-e2e`)의 simulator가 없으면 만들고, 있으면 다시 씁니다. 다른 simulator는 건드리지 않습니다.
# 종료 코드: 0 성공(표준 출력에 UDID 한 줄), 3 환경 문제(runtime이나 기기 유형 없음, 부팅 실패).
set -euo pipefail

readonly DEVICE_TYPE="com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro"
readonly RUNTIME="com.apple.CoreSimulator.SimRuntime.iOS-26-5"
readonly SIM_NAME="myungli-e2e"

fail() {
  echo "ios_sim: $1" >&2
  exit 3
}

xcrun simctl list runtimes | grep -qF "$RUNTIME" || fail "runtime $RUNTIME이 없습니다. Xcode Settings > Components에서 iOS 26.5를 받습니다."
xcrun simctl list devicetypes | grep -qF "$DEVICE_TYPE" || fail "기기 유형 $DEVICE_TYPE이 없습니다."

# 같은 이름, 같은 runtime의 simulator UDID를 찾습니다.
find_udid() {
  xcrun simctl list devices available -j | python3 -c '
import json, sys
runtime, name = sys.argv[1], sys.argv[2]
devices = json.load(sys.stdin)["devices"].get(runtime, [])
for device in devices:
    if device["name"] == name:
        print(device["udid"])
        break
' "$RUNTIME" "$SIM_NAME"
}

udid="$(find_udid)"
if [[ -z "$udid" ]]; then
  udid="$(xcrun simctl create "$SIM_NAME" "$DEVICE_TYPE" "$RUNTIME")" || fail "simulator를 만들지 못했습니다."
fi

# 이미 켜져 있으면 boot가 실패하므로 상태를 보고 켭니다.
if ! xcrun simctl list devices booted | grep -qF "$udid"; then
  xcrun simctl boot "$udid" >&2 || fail "simulator $udid를 켜지 못했습니다."
fi
xcrun simctl bootstatus "$udid" -b >/dev/null || fail "simulator $udid 부팅이 끝나지 않았습니다."

echo "$udid"
