#!/bin/sh
# 바뀐 범위의 검사만 돌립니다. 인자: test, build, e2e. 범위가 "site toss"면 `pnpm test:site`와 `pnpm test:toss`를 차례로 부릅니다.
# 범위는 WEB_SCOPE(CI가 정함), 없으면 origin/staging과 비교해 정합니다(scripts/scope.ts).
set -eu
cd "$(dirname "$0")/.."
scope="${WEB_SCOPE:-$(node scripts/scope.ts origin/staging)}"
echo "검사 범위: $scope"
case "$scope" in
  none)
    echo "빌드와 시험이 읽는 파일이 바뀌지 않아 건너뜁니다."
    exit 0
    ;;
  all)
    pnpm "$1"
    # build와 e2e의 기본 명령은 배포하는 두 사이트만 만듭니다. test는 토스판까지 모두 돕니다.
    if [ "$1" != "test" ]; then pnpm "$1:toss"; fi
    exit 0
    ;;
esac
for unit in $scope; do
  case "$unit" in
    site | social | toss) pnpm "$1:$unit" ;;
    *)
      echo "모르는 검사 범위: $unit" >&2
      exit 1
      ;;
  esac
done
