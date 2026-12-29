#!/usr/bin/env bash
# JS source map을 보관하고, Crashlytics의 호출 기록을 원래 코드 위치로 풉니다(A105).
#
#   tool/source-map.sh archive <staging|prod> <android|ios>       # release 빌드 직후
#   tool/source-map.sh symbolicate <staging|prod> <android|ios> <버전+빌드|업데이트 id> < stack.txt
#
# OTA의 source map은 tool/ota.sh가 업데이트 id로 보관합니다. Crashlytics 보고의 `updateId`가 `embedded`이면
# 버전+빌드로, 아니면 그 id로 풉니다.
# 보관 폴더는 저장소 밖(D98)입니다. 같은 빌드 번호의 다른 map은 덮지 않습니다.
set -euo pipefail
cd "$(dirname "$0")/.."

fail() {
  echo "$1" >&2
  exit 1
}

[ $# -ge 3 ] || fail "사용법은 이 파일의 머리말에 있습니다."
command="$1" env="$2" platform="$3"
case "$env/$platform" in staging/android | staging/ios | prod/android | prod/ios) ;; *) fail "환경이나 플랫폼이 틀렸습니다: $env $platform" ;; esac
maps="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/$env/source-maps"

case "$command" in
archive)
  case "$platform" in
  android) source=android/app/build/generated/sourcemaps/react/release/index.android.bundle.map ;;
  ios) source=.local/source-maps/ios.map ;;
  esac
  [ -f "$source" ] || fail "$source 이 없습니다. release 빌드 직후에 돌립니다."
  version="$(BUILD_MODE=release FIREBASE_ENV="$env" npx expo config --type public --json |
    node -e 'const c = JSON.parse(require("fs").readFileSync(0)); console.log(`${c.version}+${c.android.versionCode}`)')"
  target="$maps/$version/$platform.map"
  if [ -f "$target" ] && ! cmp -s "$source" "$target"; then
    fail "$target 이 이미 있고 내용이 다릅니다. 빌드 번호를 올렸는지 봅니다."
  fi
  mkdir -p "$(dirname "$target")"
  cp "$source" "$target"
  # OTA가 이 빌드 뒤에 네이티브 코드가 바뀌었는지 볼 때 씁니다(tool/ota.sh).
  git rev-parse HEAD > "$(dirname "$target")/commit"
  echo "보관했습니다: $target"
  ;;
symbolicate)
  [ $# -eq 4 ] || fail "빌드(예: 2.0.0+20)나 업데이트 id를 적습니다."
  npx metro-symbolicate "$maps/$4/$platform.map"
  ;;
*) fail "모르는 명령입니다: $command" ;;
esac
