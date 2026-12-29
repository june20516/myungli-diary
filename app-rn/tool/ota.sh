#!/usr/bin/env bash
# OTA(EAS Update)를 게시하고 되돌립니다(계획 0-6). 쓰는 범위는 긴급 수정입니다.
#
#   tool/ota.sh publish <staging|prod> <설명>
#   tool/ota.sh list <staging|prod>
#   tool/ota.sh rollback <staging|prod> <group id>   # 가장 최근 게시만. 그 앞 게시나 스토어 빌드의 번들로 돌아감
#
# 채널 이름은 환경 이름과 같고, 같은 앱 버전의 스토어 빌드만 받습니다. 앱은 다음에 켤 때 새 번들로 바뀝니다.
# prod 게시는 먼저 사용자 확인을 받고, main의 승격 커밋에서만 합니다(D141).
# 게시와 되돌리기는 app/README.md 스토어 빌드 대장에 적습니다. 필요: eas-cli 로그인(bran02), 스토어 빌드의 보관 기록.
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=common/release-guard.sh
source tool/common/release-guard.sh

EAS=(npx --yes eas-cli@28.5.0)
# 바뀌면 스토어 빌드가 필요한 자리. 이미 나간 앱에 없는 네이티브 코드를 새 JS가 부르면 앱이 죽습니다.
NATIVE_INPUTS=(app.config.ts config plugins modules patches package-lock.json)

fail() {
  echo "$1" >&2
  exit 1
}

command="${1:-}" env="${2:-}"
case "$command/$env" in publish/staging | publish/prod | list/staging | list/prod | rollback/staging | rollback/prod) ;; *)
  fail "사용법은 이 파일의 머리말에 있습니다."
  ;;
esac
export BUILD_MODE=release FIREBASE_ENV="$env" NODE_ENV=production
unset API_MODE API_BASE_URL STORYBOOK_ENABLED CRASHLYTICS_SELF_TEST
maps="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/$env/source-maps"
out=.local/ota

# 이 앱 버전의 마지막 스토어 빌드 뒤로 네이티브 코드가 바뀌지 않았는지 봅니다.
require_same_native_code() {
  local version="$1" build commit
  build="$(find "$maps" -mindepth 1 -maxdepth 1 -name "$version+*" 2>/dev/null | sort -t+ -k2 -n | tail -1)"
  [[ -n "$build" && -f "$build/commit" ]] || fail "버전 $version 스토어 빌드의 보관 기록이 없습니다: $maps"
  commit="$(<"$build/commit")"
  git diff --quiet "$commit" HEAD -- "${NATIVE_INPUTS[@]}" ||
    fail "스토어 빌드 ${build##*/}(${commit:0:8}) 뒤에 네이티브 입력이 바뀌었습니다. OTA가 아니라 스토어 빌드로 냅니다."
}

publish() {
  local message="$1" version channel result
  [[ -z "$(git status --porcelain)" ]] || fail "commit하지 않은 변경이 있습니다."
  if [[ "$env" == prod ]]; then require_promoted_commit; fi

  rm -rf "$out"
  mkdir -p "$out/maps"
  npx expo config --type public --json >"$out/app-config.json"
  version="$(jq -r .version "$out/app-config.json")"
  require_same_native_code "$version"

  npx expo export --platform ios --platform android --source-maps external --output-dir "$out/dist"
  local platform bundle
  for platform in ios android; do
    # source map은 Expo에 올리지 않도록 게시할 폴더에서 뺍니다.
    find "$out/dist/_expo/static/js/$platform" -name '*.map' -exec mv {} "$out/maps/$platform.map" \;
    [[ -s "$out/maps/$platform.map" ]] || fail "$platform source map이 없습니다."
    bundle="$(find "$out/dist/_expo/static/js/$platform" -name '*.hbc' | head -1)"
    channel="$(jq -r '.updates.requestHeaders."expo-channel-name" // empty' "$out/app-config.json")"
    [[ "$(guard_release "$out/app-config.json" "$channel" "$bundle")" == "$env" ]] || fail "출시 guard를 통과하지 못했습니다."
  done

  local eas_environment=preview
  if [[ "$env" == prod ]]; then eas_environment=production; fi
  result="$("${EAS[@]}" update --channel "$env" --environment "$eas_environment" --message "$message" \
    --skip-bundler --input-dir "$out/dist" --json --non-interactive)"
  jq -r '.[] | "\(.platform) \(.id)"' <<<"$result" | while read -r platform id; do
    mkdir -p "$maps/$id"
    cp "$out/maps/$platform.map" "$maps/$id/$platform.map"
    git rev-parse HEAD >"$maps/$id/commit"
    echo "$platform 업데이트 id $id (source map 보관함)"
  done
  echo "게시했습니다: $env, 버전 $version, group $(jq -r '.[0].group' <<<"$result"), 커밋 $(git rev-parse --short HEAD)"
}

case "$command" in
publish)
  [[ $# -eq 3 && -n "$3" ]] || fail "무엇을 고쳤는지 설명을 적습니다."
  publish "$3"
  ;;
list) "${EAS[@]}" update:list --branch "$env" --non-interactive ;;
rollback)
  [[ $# -eq 3 ]] || fail "되돌릴 group id를 적습니다(tool/ota.sh list $env)."
  "${EAS[@]}" update:rollback "$3" --message "되돌리기: $3" --non-interactive
  ;;
esac
