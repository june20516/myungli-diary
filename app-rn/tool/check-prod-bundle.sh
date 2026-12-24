#!/usr/bin/env bash
# prod 산출물에 staging이나 개발용 값, 빌드한 사람의 폴더 경로가 섞이지 않았는지 봅니다(계획 0-2 i, 6-2).
# JS 번들(두 플랫폼, 읽을 수 있는 형태)과 앱에 들어가는 공개 설정을 함께 검사합니다.
set -euo pipefail
cd "$(dirname "$0")/.."

out=.local/prod-bundle
# 번들에 나오면 안 되는 표지. 개발용 화면을 만드는 PR이 자기 표지를 더합니다.
markers=(
  api-staging.myungli-diary.app
  myungli-diary-staging
  "$HOME/"
  # fake 모드: 개발 메뉴, 대역 서버, fixture(시나리오 표와 응답). 번들은 한글을 코드로 바꿔 적으므로 영문 표지만 씁니다.
  scenario-picker
  'https://api.myungli-diary.app/problems/'
  consented-no-profile
  fake-access-token
  # 컴포넌트 카탈로그
  storybook-log
  # staging 모의 광고와 보상 경로(D101 ②)
  mock-rewarded
  /test/v1/billing/rewarded-ad
  # RevenueCat Test Store 키. 출시 앱에 있으면 SDK가 앱을 끝냅니다(D99 ②).
  test_VAjkMbgw
  # staging 시험: relay 주소
  127.0.0.1:47283
)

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
for marker in "${markers[@]}"; do
  if grep -rlF -- "$marker" "$out"; then
    echo "prod 산출물에 '$marker'가 있습니다." >&2
    found=1
  fi
done
[ "$found" -eq 0 ] && echo "prod 산출물에 staging 표지가 없습니다."
exit "$found"
