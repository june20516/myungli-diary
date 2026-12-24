#!/usr/bin/env bash
# 업데이트 시험(계획 3-9-6): Flutter 앱에서 값을 만들고, 지우지 않은 채 RN 앱을 덮어 설치해 그대로 이어지는지 봅니다.
#
#   tool/update/run.sh <ios|android> [draft|onboarding]
#
# 사례를 주지 않으면 둘 다 돌립니다. 기기의 앱은 지우고 시작합니다. 필요한 것:
#   .local/flutter-baseline/install/flutter-capture-debug.{app,apk}  tool/baseline/README.md의 순서로 만든 원래 앱
#   RN 개발 빌드(npm run ios, npm run android의 산출물). 다른 곳에 있으면 RN_APP으로 줍니다.
#
# 다른 기기에서 돌리려면 켜 둔 기기의 id를 E2E_DEVICE로 줍니다.
# fake 모드의 값만 봅니다. staging에 로그인한 상태는 session.sh입니다.
# 결과: .local/update/<기기>/<사례>/. 종료 코드: 0 통과, 1 실패, 3 환경 문제.
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 3

readonly APP_ID=app.myungli.diary
readonly FLUTTER_DB=myungli_diary_fake.sqlite RN_DB=myungli_diary_dev.sqlite
export PATH="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"

say() { echo "[update] $*"; }
fail() { say "$*" >&2; exit 3; }

platform="${1:-}"
case "$platform" in
  ios) package=app rn_app="${RN_APP:-.local/ios-build/Build/Products/Debug-iphonesimulator/app.app}" ;;
  android) package=apk rn_app="${RN_APP:-android/app/build/outputs/apk/debug/app-debug.apk}" ;;
  *) fail "사용: run.sh <ios|android> [draft|onboarding]" ;;
esac
shift
[[ $# -gt 0 ]] || set -- draft onboarding
flutter_app=".local/flutter-baseline/install/flutter-capture-debug.$package"
[[ -e "$flutter_app" ]] || fail "원래 앱이 없습니다: $flutter_app"
[[ -e "$rn_app" ]] || fail "RN 개발 빌드가 없습니다: $rn_app"
device="${E2E_DEVICE:-$("tool/baseline/${platform}_device.sh")}" || exit 3

install() {
  if [[ "$platform" == ios ]]; then xcrun simctl install "$device" "$1"
  else adb -s "$device" install -r "$1" >/dev/null; fi || fail "설치하지 못했습니다: $1"
}
uninstall() {
  if [[ "$platform" == ios ]]; then xcrun simctl uninstall "$device" "$APP_ID"
  else adb -s "$device" uninstall "$APP_ID" >/dev/null; fi
}
# 앱을 끄고 DB와 그 WAL을 <폴더>로 가져옵니다: pull_database <DB 이름> <폴더>
pull_database() {
  mkdir -p "$2"
  if [[ "$platform" == ios ]]; then
    xcrun simctl terminate "$device" "$APP_ID" 2>/dev/null
    local container
    container="$(xcrun simctl get_app_container "$device" "$APP_ID" data)" || return 1
    find "$container" -name "$1*" -exec cp {} "$2/" \;
  else
    adb -s "$device" shell am force-stop "$APP_ID"
    adb -s "$device" exec-out "run-as $APP_ID sh -c 'find . -name \"$1*\" | tar -cf - -T -'" |
      tar -xf - -C "$2" -s '|.*/||'
  fi
  [[ -f "$2/$1" ]] || { say "DB를 가져오지 못했습니다: $1"; return 1; }
}
hash_of() { (cd "$1" && shasum -- *); }

run_case() {
  local name="$1" flutter_case table out=".local/update/$platform/$1"
  case "$name" in
    draft) flutter_case=diary-edit__draft table=diary_drafts ;;
    onboarding) flutter_case=onboard-birth__default table=onboarding_inputs ;;
    *) fail "없는 사례입니다: $name" ;;
  esac
  rm -rf "$out"
  mkdir -p "$out"

  uninstall
  install "$flutter_app"
  python3 tool/baseline/make_screen_flows.py "$out/flows" "$flutter_case" >/dev/null || return 1
  # 하드웨어 자판으로 인식한 시뮬레이터에는 화면 자판과 이 버튼이 없습니다.
  perl -pi -e 's/\{"tapOn": "키보드 내리기"\}/{"tapOn": {"text": "키보드 내리기", "optional": true}}/' "$out/flows/"*.yaml
  # 뒤로 버튼의 자리는 상태 줄과 내비게이션 바의 높이에 따라 달라, Android는 시스템의 뒤로를 씁니다.
  [[ "$platform" == ios ]] || perl -pi -e 's/\{"tapOn": \{"point": "6%,10%"\}\}/back/' "$out/flows/"*.yaml
  tool/baseline/capture.sh "$device" "$out/flows" "$out/flutter" || return 1
  pull_database "$FLUTTER_DB" "$out/before" || return 1

  install "$rn_app"
  tool/e2e/run.sh "$platform" ".maestro/update/$name.yaml" || return 1
  pull_database "$FLUTTER_DB" "$out/after" && pull_database "$RN_DB" "$out/rn" || return 1

  if [[ "$(hash_of "$out/before")" != "$(hash_of "$out/after")" ]]; then
    say "Flutter 앱의 DB가 바뀌었습니다"
    return 1
  fi
  python3 tool/update/compare_import.py "$out/before/$FLUTTER_DB" "$out/rn/$RN_DB" "$table"
}

code=0
for name in "$@"; do
  if run_case "$name"; then say "$name 통과"; else say "$name 실패"; code=1; fi
done
exit "$code"
