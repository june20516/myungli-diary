#!/usr/bin/env bash
# stall-watch.sh의 JSON 판정 함수(participants, unanswered_uplinks, orphan_fragos)를 고정 입력으로 시험합니다.
# 사용: tools/audesq/test_stall_watch.sh  (실패하면 0이 아닌 값으로 끝남)
set -u
# shellcheck source=stall-watch.sh
. "$(dirname "$0")/stall-watch.sh"

failures=0
check() {
  local name="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    echo "통과: $name"
  else
    echo "실패: $name"
    echo "  기대: $(printf '%q' "$expected")"
    echo "  실제: $(printf '%q' "$actual")"
    failures=$((failures + 1))
  fi
}

ruling() { # 번호 종류 [추가 줄]
  printf '<!-- audesq-ruling -->\n번호: %s\n누가: x\n종류: %s\n%s\nDeviation: 없음\n' "$1" "$2" "${3:-}"
}

charter_only=$(jq -n --arg body $'## Objective\n무엇\n\n## 참여 단위\nserver, app, writing. 지휘는 결정 로그.\n\n## Endstate' \
  '{body: $body, comments: []}')
check "Charter의 참여 단위" $'app\nserver\nwriting' "$(participants <<<"$charter_only")"

with_ruled=$(jq -n --arg body $'## 참여 단위\nserver, app, writing.' \
  --arg r1 "$(ruling AQ3-R5 'Command ruling' '참여 단위: server, app, writing, design')" \
  --arg r2 "$(ruling AQ3-R9 'Command ruling' '참여 단위: server, app, writing, design, web')" \
  '{body: $body, comments: [{body: $r1, createdAt: "2026-12-10T01:00:00Z"}, {body: "그냥 코멘트 참여 단위: core", createdAt: "2026-12-10T01:01:00Z"}, {body: $r2, createdAt: "2026-12-10T02:00:00Z"}]}')
check "Command ruling이 더한 참여 단위(마지막 것)" $'app\ndesign\nserver\nweb\nwriting' "$(participants <<<"$with_ruled")"

now=$(jq -n '"2026-12-10T02:00:00Z" | fromdateiso8601')
uplinks=$(jq -n \
  --arg u1 "$(ruling AQ3-WR2 Uplink)" \
  --arg u2 "$(ruling AQ3-A5 Uplink)" \
  --arg u3 "$(ruling AQ3-S3 Uplink)" \
  --arg answer "$(ruling AQ3-R4 'Command ruling' '답하는 Uplink: AQ3-WR2')" \
  --arg field "$(ruling AQ3-A1 'Field ruling')" \
  '{body: "", comments: [
     {body: $u1, createdAt: "2026-12-09T23:55:00Z"},
     {body: $u2, createdAt: "2026-12-10T01:00:00Z"},
     {body: $u3, createdAt: "2026-12-10T01:55:00Z"},
     {body: $answer, createdAt: "2026-12-10T01:20:00Z"},
     {body: $field, createdAt: "2026-12-10T00:10:00Z"}]}')
check "답 없는 Uplink만, 10분 지난 것만" $'AQ3-A5\t2026-12-10T01:00:00Z' "$(unanswered_uplinks "$now" 600 <<<"$uplinks")"

issues='[
  {"number": 1626, "title": "Ledger", "labels": [{"name": "audesq:ledger"}, {"name": "to:root"}]},
  {"number": 1629, "title": "app Frago", "labels": [{"name": "audesq"}, {"name": "to:app"}]},
  {"number": 1634, "title": "[drift] design: PR #1630", "labels": [{"name": "drift"}, {"name": "to:design"}]},
  {"number": 1700, "title": "root 일", "labels": [{"name": "to:root"}]}]'
check "참여하지 않는 단위 앞 Frago" $'1634\tdesign\t[drift] design: PR #1630' "$(orphan_fragos "server app writing" <<<"$issues")"
check "참여 단위면 알리지 않음" "" "$(orphan_fragos "server app writing design" <<<"$issues")"

runs='[
  {"databaseId": 1, "headSha": "58c42ca8aaaa", "conclusion": "failure", "workflowName": "app"},
  {"databaseId": 2, "headSha": "58c42ca8aaaa", "conclusion": "success", "workflowName": "ci-gate"},
  {"databaseId": 3, "headSha": "ffff0000bbbb", "conclusion": "failure", "workflowName": "app"},
  {"databaseId": 4, "headSha": "a7affb9a0000", "conclusion": null, "workflowName": "app"}]'
check "Sortie 병합 커밋의 실패 run만" $'1\tapp\t58c42ca' "$(failed_staging_runs "58c42ca8aaaa a7affb9a0000" <<<"$runs")"
check "병합 커밋이 없으면 없음" "" "$(failed_staging_runs "" <<<"$runs")"

if [ "$failures" -ne 0 ]; then
  echo "실패 $failures건"
  exit 1
fi
echo "모두 통과"
