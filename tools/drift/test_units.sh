#!/usr/bin/env bash
# tools/drift/units.sh의 단위 모드 판정을 고정 입력으로 시험합니다.
# 사용: bash tools/drift/test_units.sh  (실패하면 0이 아닌 값으로 끝남)
set -u
# shellcheck source=units.sh
. "$(dirname "$0")/units.sh"

failures=0

# 인자: 시험 이름, 이벤트, 기대 결과("단위=모드" 공백 구분, 적지 않은 단위는 none), 바뀐 경로...
check_modes() {
  local name="$1" event="$2" expected="$3" changed actual="" unit mode
  shift 3
  changed=$(printf '%s\n' "$@")
  for unit in $UNIT_NAMES; do
    mode=$(unit_mode "$unit" "$(unit_inputs "$unit" "$changed")" "$event")
    [ "$mode" = none ] || actual="$actual $unit=$mode"
  done
  actual="${actual# }"
  if [ "$expected" = "$actual" ]; then
    echo "통과: $name"
  else
    echo "실패: $name"
    echo "  기대: $expected"
    echo "  실제: $actual"
    failures=$((failures + 1))
  fi
}

check_modes "IA 화면 목록은 server, app, app-rn, writing, design이 받음" pull_request \
  "server=drift app=drift app-rn=drift writing=drift design=drift" docs/ia/screens.json
check_modes "push에서는 drift를 돌리지 않음" push "" docs/ia/screens.json
check_modes "토스판 IA는 web, writing, design이 받음(앱과 server는 받지 않음)" pull_request \
  "writing=drift design=drift web=drift" docs/ia/toss.json
check_modes "토스판 화면 문구 생성물은 web이 받음" pull_request \
  "writing=own web=drift" docs/identity/writing/generated/toss/ko.json
check_modes "신년 리포트 견본 응답은 server 소유, web이 받음" pull_request \
  "server=own web=drift" server/api/examples/new-year-report-me.json
# Flutter 앱 동결 동안(D161 계획 2-1-3) 앱 쪽에서는 RN(app-rn)만 REST 계약을 받습니다.
check_modes "REST 계약은 server 소유, app-rn과 web이 받음" pull_request "server=own app-rn=drift web=drift" server/api/openapi.yaml
check_modes "design 글자 수 상한 표는 design 소유, writing이 받음" pull_request \
  "writing=drift design=own" docs/identity/design/lengths.md
check_modes "design 과정 문서만 바뀌면 고르지 않음" pull_request "" docs/identity/design/decisions.md
check_modes "법적 문서 원문(.md)은 web만 받음" pull_request "web=drift" docs/legal/ko/privacy.md
check_modes "app의 .md만 바뀌면 고르지 않음" pull_request "" app/README.md
check_modes "core/docs는 고르지 않음" pull_request "" core/docs/rules-map/rules_map.toml
check_modes "단위 workflow가 바뀌면 own" pull_request "app=own" .github/workflows/app.yml
check_modes "app-rn workflow는 app-rn만 own" pull_request "app-rn=own" .github/workflows/app-rn.yml
check_modes "app-rn 코드는 app-rn만 own" pull_request "app-rn=own" app-rn/package.json
check_modes "Flutter app 코드는 app만 own" pull_request "app=own" app/lib/main.dart
check_modes "app-rn의 .md만 바뀌면 고르지 않음" pull_request "" app-rn/CLAUDE.md
check_modes "디자인 토큰은 app, app-rn, web이 받음" pull_request \
  "app=drift app-rn=drift design=own web=drift" docs/identity/design/tokens/color.light.tokens.json
check_modes "ci-gate.yml만 바뀌면 모두 gate" pull_request \
  "core=gate server=gate app=gate app-rn=gate writing=gate design=gate web=gate" .github/workflows/ci-gate.yml

# 받는 쪽 라벨: app-rn은 사람 쪽 단위 app의 일부입니다.
for pair in app-rn=app app=app server=server; do
  if [ "$(unit_label "${pair%%=*}")" = "${pair#*=}" ]; then
    echo "통과: 라벨 ${pair}"
  else
    echo "실패: 라벨 ${pair} (실제 $(unit_label "${pair%%=*}"))"
    failures=$((failures + 1))
  fi
done

if [ "$failures" -ne 0 ]; then
  echo "실패 ${failures}건"
  exit 1
fi
echo "모두 통과"
