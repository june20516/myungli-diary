#!/usr/bin/env bash
# prod 산출물에 staging이나 개발용 값, 빌드한 사람의 폴더 경로가 섞이지 않았는지 봅니다(계획 0-2 i, 6-2).
# JS 번들(두 플랫폼, 읽을 수 있는 형태)과 앱에 들어가는 공개 설정을 함께 검사합니다.
set -euo pipefail
cd "$(dirname "$0")/.."

out=.local/prod-bundle
# shellcheck source=common/staging-markers.sh
source tool/common/staging-markers.sh

export BUILD_MODE=release FIREBASE_ENV="${FIREBASE_ENV:-prod}"

rm -rf "$out"
npx expo export --platform ios --platform android --no-bytecode --output-dir "$out"
npx expo config --type public --json > "$out/app-config.json"

if [ -z "$(find "$out/_expo" -name '*.js' -print -quit)" ]; then
  echo "JS 번들을 찾지 못했습니다: $out" >&2
  exit 2
fi

found=0
if grep -q appCheckDebugToken "$out/app-config.json"; then
  echo "prod 설정에 App Check debug 토큰이 있습니다." >&2
  found=1
fi
reject_staging_markers "$out" || found=1
[ "$found" -eq 0 ] && echo "prod 산출물에 staging 표지가 없습니다."
exit "$found"
