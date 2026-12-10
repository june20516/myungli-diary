#!/usr/bin/env bash
# AUDESQ Charter의 참여 단위 뽑기(README §2 5번): Objective가 바꿀 경로를 넣으면, ci-gate와 같은 기준
# (tools/drift/units.sh)으로 그 경로를 소유하는 단위와 계약을 받는(drift가 생기는) 단위를 출력합니다.
# 아직 없는 경로도 넣을 수 있습니다(판정은 경로 문자열로만 함).
# 사용: tools/audesq/consumers.sh docs/ia/screens.json server/api/openapi.yaml
# 출력: "<단위><TAB>own|drift" 줄. own은 그 경로를 고치는 단위, drift는 따라와야 하는 단위입니다. root 경로는 출력하지 않습니다.
set -u
# shellcheck source=../drift/units.sh
. "$(dirname "$0")/../drift/units.sh"

if [ "$#" -eq 0 ]; then
  echo "사용: $0 <바꿀 경로>..." >&2
  exit 2
fi

changed=$(printf '%s\n' "$@")
for unit in $UNIT_NAMES; do
  mode=$(unit_mode "$unit" "$(unit_inputs "$unit" "$changed")" pull_request)
  case "$mode" in
    own | drift) printf '%s\t%s\n' "$unit" "$mode" ;;
  esac
done
