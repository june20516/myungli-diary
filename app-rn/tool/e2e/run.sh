#!/usr/bin/env bash
# Maestro 흐름을 기기 한 대에서 돌립니다.
#
#   tool/e2e/run.sh <ios|android> [--staging] [흐름 파일...]
#   예) tool/e2e/run.sh ios .maestro/flows/launch.yaml
#
# 흐름을 주지 않으면 .maestro/flows 전부입니다. 기기는 기준 그림과 같은 조합(tool/baseline/*_device.sh)이고, 다른
# 기기에서 돌리려면 켜 둔 기기의 id를 E2E_DEVICE로 줍니다. 개발 빌드가 깔려 있어야 합니다. JS는 이 스크립트가 띄운
# Metro에서 받으므로 코드만 고쳤으면 다시 빌드하지 않습니다.
#
# 기본은 대역 서버(fake 모드)입니다. --staging은 `staging` 태그가 붙은 흐름만 staging server에 대고 돌립니다. 로그인은
# relay(tool/e2e/staging/)가 대신하고, 끝나면(통과, 실패, 중단 모두) 만든 테스트 계정을 지웁니다. 비밀은 Secret
# Manager에서 relay의 stdin으로 바로 넘겨 출력, 파일, 인자, 환경 변수에 남기지 않습니다. gcloud 로그인이 필요합니다.
#
# 결과: .local/e2e/<기기>/ (그림은 screenshots/, 기록은 maestro.log)
# 종료 코드: 0 통과, 1 흐름 실패, 3 환경 문제(기기, 앱, 포트, 로그인), 4 시간 초과(E2E_TIMEOUT초, 기본 1800).
set -uo pipefail
cd "$(dirname "$0")/../.." || exit 3

readonly APP_ID=app.myungli.diary METRO_PORT=47392 RELAY_PORT=47283
readonly STAGING_PROJECT="${MYUNGLI_STAGING_PROJECT:-myungli-diary-staging}"
export PATH="$HOME/.maestro/bin:${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
export MAESTRO_DRIVER_STARTUP_TIMEOUT=120000

say() { echo "[e2e] $*"; }
fail() { say "$*" >&2; exit 3; }

platform="${1:-}"
[[ "$platform" == ios || "$platform" == android ]] || fail "사용: run.sh <ios|android> [--staging] [흐름 파일...]"
shift
staging=""
if [[ "${1:-}" == --staging ]]; then staging=1; shift; fi

ensure_port_free() {
  if nc -z localhost "$1" 2>/dev/null; then fail "포트 $1을 쓰고 있습니다. 다른 실행이 끝난 뒤 다시 돌립니다."; fi
}

# 다른 실행이 도는 중이면 그 기록을 지우기 전에 멈춥니다.
ensure_port_free "$METRO_PORT"
ensure_port_free "$RELAY_PORT"
out="$PWD/.local/e2e/$platform"
rm -rf "$out"
mkdir -p "$out/screenshots"

command -v maestro >/dev/null || fail "maestro가 없습니다."
device="${E2E_DEVICE:-$("tool/baseline/${platform}_device.sh")}" || exit 3
if [[ "$platform" == ios ]]; then
  xcrun simctl get_app_container "$device" "$APP_ID" >/dev/null 2>&1
else
  adb -s "$device" shell pm path "$APP_ID" >/dev/null
fi || fail "${device}에 앱이 없습니다. 개발 빌드(npm run $platform)를 먼저 설치합니다."

metro_pid="" relay_pid="" reversed_ports=()
finish() {
  # relay는 SIGTERM을 받으면 테스트 계정을 지우고 끝납니다.
  if [[ -n "$relay_pid" ]]; then
    kill -TERM "$relay_pid" 2>/dev/null
    wait "$relay_pid" 2>/dev/null
    grep '정리 결과' "$out/relay.log" || say "테스트 계정을 정리하지 못했습니다: $out/relay.log"
  fi
  if [[ -n "$metro_pid" ]]; then
    kill "$metro_pid" 2>/dev/null
    wait "$metro_pid" 2>/dev/null
  fi
  for port in ${reversed_ports[@]+"${reversed_ports[@]}"}; do
    adb -s "$device" reverse --remove "tcp:$port" >/dev/null 2>&1
  done
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# 띄운 서버가 답할 때까지 기다립니다: wait_for <이름> <pid> <주소> <초>
wait_for() {
  for _ in $(seq $(($4 * 4))); do
    curl -sf -o /dev/null --max-time 1 "$3" && return
    kill -0 "$2" 2>/dev/null || break
    sleep 0.25
  done
  fail "$1이 준비되지 않았습니다(기록 $out)"
}

reach_mac_port() {
  [[ "$platform" == android ]] || return 0
  adb -s "$device" reverse "tcp:$1" "tcp:$1" >/dev/null || fail "adb reverse tcp:$1에 실패했습니다."
  reversed_ports+=("$1")
}

if [[ -n "$staging" ]]; then
  gcloud auth print-access-token >/dev/null 2>&1 || fail "gcloud에 로그인되어 있지 않습니다(gcloud auth login)."
  api_base="$(node -p 'require("./config/env/staging.json").API_BASE_URL')" || exit 3
  gcloud secrets versions access latest --secret=TEST_LOGIN_SECRET --project="$STAGING_PROJECT" 2>"$out/gcloud.log" |
    node --import tsx tool/e2e/staging/relay.ts "$api_base" 2>"$out/relay.log" &
  relay_pid=$!
  wait_for relay "$relay_pid" "http://127.0.0.1:$RELAY_PORT/ready" 15
  reach_mac_port "$RELAY_PORT"
  export API_MODE=staging-e2e FIREBASE_ENV=staging
  tags=(--include-tags staging)
  # 테스트 계정의 시간대에서 본 오늘입니다.
  today="$(TZ=Asia/Seoul date +%F)"
else
  export API_MODE=fake
  tags=()
  today=2026-10-13
fi

# CI=1이면 파일을 지켜보지 않아, 도는 중에 코드를 고쳐도 흐름이 흔들리지 않습니다.
CI=1 BUILD_MODE=debug SCENARIO=none node_modules/.bin/expo start --dev-client --port "$METRO_PORT" >"$out/metro.log" 2>&1 &
metro_pid=$!
wait_for Metro "$metro_pid" "http://localhost:$METRO_PORT/status" 60
reach_mac_port "$METRO_PORT"

[[ $# -gt 0 ]] || set -- .maestro
say "${device}에서 돌립니다: $*"
started=$(date +%s)
# macOS에는 timeout이 없어 perl의 alarm을 씁니다.
perl -e 'alarm shift; exec @ARGV or exit 3' "${E2E_TIMEOUT:-1800}" \
  maestro --device "$device" test ${tags[@]+"${tags[@]}"} \
  -e METRO="http%3A%2F%2Flocalhost%3A$METRO_PORT" -e TODAY="$today" \
  --test-output-dir "$out/runs" "$@" 2>&1 | tee "$out/maestro.log"
code=${PIPESTATUS[0]}

duplicated="$(find "$out/runs" -name '*__*.png' -exec basename {} \; 2>/dev/null | sort | uniq -d)"
find "$out/runs" -name '*__*.png' -exec cp {} "$out/screenshots/" \; 2>/dev/null
if [[ -n "$duplicated" ]]; then
  say "이름이 같은 그림이 있어 일부가 덮였습니다. 흐름 이름(FLOW)을 다르게 합니다: $duplicated"
  [[ "$code" -ne 0 ]] || code=1
fi

say "종료 코드 $code, $(($(date +%s) - started))초, 그림 $(find "$out/screenshots" -name '*.png' | wc -l | tr -d ' ')장, 기록 $out"
case "$code" in
  0) exit 0 ;;
  142) exit 4 ;;
  *) exit 1 ;;
esac
