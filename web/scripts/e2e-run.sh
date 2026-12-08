#!/bin/sh
# 이미 만든 빌드(pnpm e2e:build)로 Hosting 에뮬레이터 위 Playwright만 돌립니다. 인자는 playwright test에 그대로 넘깁니다.
# 예: pnpm e2e:run --project social -g "참여 숫자", pnpm e2e:run e2e/social-resolution.spec.ts
set -eu
cd "$(dirname "$0")/.."
args=""
for arg in "$@"; do
  args="$args '$(printf '%s' "$arg" | sed "s/'/'\\\\''/g")'"
done
exec pnpm exec firebase emulators:exec --only hosting --project demo-myungli-web "pnpm exec playwright test -c e2e/playwright.config.ts$args"
