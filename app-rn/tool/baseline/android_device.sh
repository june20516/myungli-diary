#!/usr/bin/env bash
# 기준 그림용 Android 에뮬레이터를 띄우고 기기 이름을 출력합니다(계획 3-0-1).
# 조합: API 34 google_apis arm64, pixel_7 화면, 포트 5584. AVD가 없으면 이미 받아 둔 시스템 이미지로 만듭니다.
# 사용: android_device.sh [light|dark]. 테마를 주지 않으면 light입니다.
# 다른 에뮬레이터는 건드리지 않습니다. 종료 코드: 0 성공, 3 환경 문제.
set -euo pipefail

readonly AVD=myungli_rn_api34 PORT=5584
readonly SERIAL="emulator-$PORT"
readonly THEME="${1:-light}"
readonly IMAGE='system-images;android-34;google_apis;arm64-v8a'
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
adb() { "$sdk/platform-tools/adb" -s "$SERIAL" "$@"; }
fail() { echo "android_device: $1" >&2; exit 3; }

[[ -x "$sdk/platform-tools/adb" ]] || fail "adb가 없습니다."
[[ -d "$sdk/system-images/android-34/google_apis/arm64-v8a" ]] || fail "$IMAGE 이미지가 없습니다."

config="$HOME/.android/avd/$AVD.avd/config.ini"
if [[ ! -f "$config" ]]; then
  avdmanager="$(ls -d "$sdk"/cmdline-tools/*/bin/avdmanager | tail -1)"
  echo no | "$avdmanager" create avd -n "$AVD" -k "$IMAGE" -d pixel_7 >&2 || fail "AVD를 만들지 못했습니다."
fi
# 기본값(RAM 2G, CPU 렌더링)에서는 에뮬레이터가 자주 멈춥니다(#1756).
perl -ni -e 'print unless /^(hw\.ramSize|hw\.cpu\.ncore|hw\.gpu\.enabled|hw\.gpu\.mode|disk\.dataPartition\.size)=/' "$config"
printf '%s\n' hw.ramSize=4096 hw.cpu.ncore=4 hw.gpu.enabled=yes hw.gpu.mode=host disk.dataPartition.size=8G >> "$config"

if ! adb get-state >/dev/null 2>&1; then
  nohup "$sdk/emulator/emulator" -avd "$AVD" -port "$PORT" -no-window -no-audio -no-boot-anim -no-snapshot \
    > "${TMPDIR:-/tmp}/$AVD.log" 2>&1 &
fi
for _ in $(seq 90); do
  [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]] && break
  sleep 1
done
[[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]] || fail "90초 안에 부팅하지 못했습니다."

# 그림이 실행마다 같도록 움직임과 상태 줄을 고정합니다.
for scale in window_animation_scale transition_animation_scale animator_duration_scale; do
  adb shell settings put global "$scale" 0
done
if [[ "$THEME" == dark ]]; then night=yes; else night=no; fi
adb shell cmd uimode night "$night" >/dev/null
adb shell settings put global sysui_demo_allowed 1
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
demo enter
demo clock -e hhmm 1200
demo battery -e level 100 -e plugged false
demo network -e wifi show -e level 4 -e mobile hide
demo notifications -e visible false
echo "$SERIAL"
