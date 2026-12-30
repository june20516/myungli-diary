#!/usr/bin/env bash
# tools/audesq/consumers.sh를 고정 입력으로 시험합니다.
# 사용: bash tools/audesq/test_consumers.sh  (실패하면 0이 아닌 값으로 끝남)
set -u
script="$(dirname "$0")/consumers.sh"
failures=0

check() {
  local name="$1" expected="$2" actual
  shift 2
  actual=$(bash "$script" "$@" | tr '\t\n' ': ' | sed 's/ $//')
  if [ "$expected" = "$actual" ]; then
    echo "통과: $name"
  else
    echo "실패: $name"
    echo "  기대: $expected"
    echo "  실제: $actual"
    failures=$((failures + 1))
  fi
}

# AQ3: IA 글 자리와 REST 계약을 바꿨는데 Charter가 design을 빼먹은 경우(AQ3-R5)
check "AQ3 Charter(IA와 REST)" "server:own app:drift app-rn:drift writing:drift design:drift web:drift" \
  docs/ia/screens.json server/api/openapi.yaml
check "root 경로만이면 출력 없음" "" docs/decisions.md
if bash "$script" >/dev/null 2>&1; then
  echo "실패: 인자 없으면 실패해야 함"
  failures=$((failures + 1))
else
  echo "통과: 인자 없으면 실패"
fi

if [ "$failures" -ne 0 ]; then
  echo "실패 ${failures}건"
  exit 1
fi
echo "모두 통과"
