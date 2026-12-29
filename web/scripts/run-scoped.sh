#!/bin/sh
# 바뀐 범위의 검사만 돌립니다. 인자: test, build, e2e. 범위가 site면 `pnpm test:site`처럼 부릅니다.
# 범위는 WEB_SCOPE(CI가 정함), 없으면 origin/staging과 비교해 정합니다(scripts/scope.ts).
set -eu
cd "$(dirname "$0")/.."
scope="${WEB_SCOPE:-$(node scripts/scope.ts origin/staging)}"
echo "검사 범위: $scope"
case "$scope" in
  all) exec pnpm "$1" ;;
  site | social) exec pnpm "$1:$scope" ;;
  none) echo "빌드와 시험이 읽는 파일이 바뀌지 않아 건너뜁니다." ;;
  *)
    echo "모르는 검사 범위: $scope" >&2
    exit 1
    ;;
esac
