#!/usr/bin/env bash
# 업데이트 시험(계획 5-3)의 로그인 몫: staging에 로그인해 쓰던 Flutter 앱을 RN 앱으로 덮어 설치합니다.
#
#   tool/update/session.sh <ios|android> [member|signed-out|pending-revoke|reinstall]
#
# 사례를 주지 않으면 모두 돌립니다. 다른 기기에서 돌리려면 켜 둔 기기의 id를 E2E_DEVICE로 줍니다. 기기의 앱은 지우고
# 시작합니다. fake 모드의 이어받기는 run.sh입니다. 필요한 것:
#   .local/flutter-baseline/install/flutter-session-debug.{app,apk}  flutter_session_main.dart로 만든 원래 앱
#   RN 개발 빌드(npm run ios, npm run android의 산출물)
#   gcloud 로그인(relay가 staging 테스트 계정을 만들고 끝나면 지움)
#
# 사례
#   member          로그인과 적던 일기가 그대로 보임
#   signed-out      로그아웃한 채였으면 시작 화면. 옛 토큰을 쓰지 않음
#   pending-revoke  오프라인으로 로그아웃해 폐기하지 못한 세션을 새 앱이 폐기함
#   reinstall       원래 앱을 지운 뒤 새로 깔면 시작 화면. iOS Keychain에 남은 로그인을 쓰지 않음
#
# 결과: .local/update/<기기>/session-<사례>/. 종료 코드: 0 통과, 1 실패, 3 환경 문제.
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 3

readonly APP_ID=app.myungli.diary METRO_PORT=47392 RELAY_PORT=47283 LOG_PORT=47284
readonly STAGING_PROJECT="${MYUNGLI_STAGING_PROJECT:-myungli-diary-staging}"
export PATH="$HOME/.maestro/bin:${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true MAESTRO_DRIVER_STARTUP_TIMEOUT=120000

say() { echo "[update] $*"; }
fail() { say "$*" >&2; exit 3; }

platform="${1:-}"
case "$platform" in
  ios) package=app rn_app=.local/ios-build/Build/Products/Debug-iphonesimulator/app.app ;;
  android) package=apk rn_app=android/app/build/outputs/apk/debug/app-debug.apk ;;
  *) fail "사용: session.sh <ios|android> [member|signed-out|pending-revoke|reinstall]" ;;
esac
shift
[[ $# -gt 0 ]] || set -- member signed-out pending-revoke reinstall
flutter_app=".local/flutter-baseline/install/flutter-session-debug.$package"
[[ -e "$flutter_app" ]] || fail "원래 앱이 없습니다: $flutter_app"
[[ -e "$rn_app" ]] || fail "RN 개발 빌드가 없습니다: $rn_app"
for port in "$METRO_PORT" "$RELAY_PORT" "$LOG_PORT"; do
  if nc -z localhost "$port" 2>/dev/null; then fail "포트 ${port}을 쓰고 있습니다."; fi
done
gcloud auth print-access-token >/dev/null 2>&1 || fail "gcloud에 로그인되어 있지 않습니다."
device="${E2E_DEVICE:-$("tool/baseline/${platform}_device.sh")}" || exit 3

out="$PWD/.local/update/$platform"
mkdir -p "$out"
api_base="$(node -p 'require("./config/env/staging.json").API_BASE_URL')" || exit 3
servers=()
finish() {
  for pid in ${servers[@]+"${servers[@]}"}; do kill -TERM "$pid" 2>/dev/null && wait "$pid" 2>/dev/null; done
  grep '정리 결과' "$out/relay.log"
  if [[ "$platform" == android ]]; then
    for port in "$METRO_PORT" "$RELAY_PORT" "$LOG_PORT"; do adb -s "$device" reverse --remove "tcp:$port" >/dev/null 2>&1; done
  fi
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# 비밀은 relay의 stdin으로만 넘깁니다(tool/e2e/run.sh와 같음).
gcloud secrets versions access latest --secret=TEST_LOGIN_SECRET --project="$STAGING_PROJECT" 2>"$out/gcloud.log" |
  node --import tsx tool/e2e/staging/relay.ts "$api_base" 2>"$out/relay.log" &
servers+=($!)
node --import tsx tool/update/request-log.ts "$api_base" >"$out/requests.log" 2>&1 &
servers+=($!)
CI=1 BUILD_MODE=debug FIREBASE_ENV=staging API_BASE_URL="http://localhost:$LOG_PORT" \
  node_modules/.bin/expo start --dev-client --port "$METRO_PORT" >"$out/metro.log" 2>&1 &
servers+=($!)
for port in "$METRO_PORT" "$RELAY_PORT" "$LOG_PORT"; do
  for _ in $(seq 120); do nc -z localhost "$port" 2>/dev/null && break; sleep 0.5; done
  nc -z localhost "$port" 2>/dev/null || fail "포트 ${port}의 server가 뜨지 않았습니다(기록 $out)"
  if [[ "$platform" == android ]]; then adb -s "$device" reverse "tcp:$port" "tcp:$port" >/dev/null || exit 3; fi
done

install() {
  if [[ "$platform" == ios ]]; then xcrun simctl install "$device" "$1"
  else adb -s "$device" install -r "$1" >/dev/null; fi || fail "설치하지 못했습니다: $1"
}
uninstall() {
  if [[ "$platform" == ios ]]; then xcrun simctl uninstall "$device" "$APP_ID"
  else adb -s "$device" uninstall "$APP_ID" >/dev/null 2>&1; fi
}
# 흐름 하나를 돌립니다: flow <이름> <결과 폴더> [Maestro 인자...]
flow() {
  local name="$1" folder="$2"
  shift 2
  maestro --device "$device" test "$@" -e METRO="http%3A%2F%2Flocalhost%3A$METRO_PORT" \
    --test-output-dir "$folder/runs" ".maestro/update/session/$name.yaml" >"$folder/$name.log" 2>&1 && return
  say "$name 실패"
  grep -E 'FAILED|Assertion|not found' "$folder/$name.log" | head -3
  return 1
}
# 새 앱이 보낸 로그인 요청의 줄 수: sent <요청 → 상태>
sent() { grep -cF "$1" "$requests"; }

run_case() {
  local name="$1" folder="$out/session-$1" flutter=flutter-logout start=session.start rn=rn-signed-out
  case "$name" in
    member) flutter=flutter-member rn=rn-member ;;
    reinstall) flutter=flutter-member ;;
    pending-revoke) start=session.start-cut-logout ;;
    signed-out) ;;
    *) fail "없는 사례입니다: $name" ;;
  esac
  rm -rf "$folder"
  mkdir -p "$folder"

  uninstall
  install "$flutter_app"
  flow "$flutter" "$folder" -e START="$start" || return 1
  if [[ "$name" == reinstall ]]; then uninstall; fi

  local before requests="$folder/requests.log"
  before="$(wc -l <"$out/requests.log")"
  install "$rn_app"
  flow "$rn" "$folder" || return 1
  sleep 3
  tail -n +"$((before + 1))" "$out/requests.log" >"$requests"

  local refreshed revoked
  refreshed="$(sent 'POST /v1/auth/refresh → 200')" revoked="$(sent 'POST /v1/auth/logout → 204')"
  say "$name: 새 앱의 요청 $(wc -l <"$requests" | tr -d ' ')개, 갱신 $refreshed, 폐기 $revoked"
  case "$name" in
    member) [[ "$refreshed" -ge 1 && "$revoked" == 0 ]] ;;
    pending-revoke) [[ "$refreshed" == 1 && "$revoked" == 1 ]] ;;
    *) ! grep -q '/v1/auth/' "$requests" ;;
  esac
}

code=0
for name in "$@"; do
  started=$SECONDS
  if run_case "$name"; then say "$name 통과($((SECONDS - started))초)"; else say "$name 실패($((SECONDS - started))초)"; code=1; fi
done
exit "$code"
