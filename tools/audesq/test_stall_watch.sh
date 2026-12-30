#!/usr/bin/env bash
# stall-watch.sh의 JSON 판정 함수(participants, unanswered_uplinks, orphan_fragos, failed_staging_runs, stall_events, stall_state)를 고정 입력으로 시험합니다.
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
check "drift 제목의 원인 PR" "2039" "$(drift_source_pr '[drift] app-rn: PR #2039 계약 변경 따라잡기')"
check "단위 이름에 붙임표가 없는 drift 제목" "430" "$(drift_source_pr '[drift] web: PR #430 계약 변경 따라잡기')"
check "참여 단위면 알리지 않음" "" "$(orphan_fragos "server app writing design" <<<"$issues")"

runs='[
  {"databaseId": 1, "headSha": "58c42ca8aaaa", "conclusion": "failure", "workflowName": "app"},
  {"databaseId": 2, "headSha": "58c42ca8aaaa", "conclusion": "success", "workflowName": "ci-gate"},
  {"databaseId": 3, "headSha": "ffff0000bbbb", "conclusion": "failure", "workflowName": "app"},
  {"databaseId": 4, "headSha": "a7affb9a0000", "conclusion": null, "workflowName": "app"}]'
check "Sortie 병합 커밋의 실패 run만" $'1\tapp\t58c42ca' "$(failed_staging_runs "58c42ca8aaaa a7affb9a0000" <<<"$runs")"
check "병합 커밋이 없으면 없음" "" "$(failed_staging_runs "" <<<"$runs")"

# Stall 판정(README §6): 결과 사건만 진척, Sitrep과 유예.
sortie='{
  "issues": [
    {"createdAt": "2026-12-10T10:00:00Z", "closedAt": null, "comments": [
      {"body": "<!-- audesq-ruling -->\n번호: AQ4-A1", "createdAt": "2026-12-10T11:00:00Z"},
      {"body": "체크 목록 갱신", "createdAt": "2026-12-10T13:30:00Z"},
      {"body": "규칙 설명: Sitrep은 `<!-- audesq-sitrep -->` 표지로 묻습니다", "createdAt": "2026-12-10T13:40:00Z"}]},
    {"createdAt": "2026-12-10T10:10:00Z", "closedAt": null, "comments": [
      {"body": "<!-- audesq-baton -->\nBaton(design → app)", "createdAt": "2026-12-10T12:00:00Z"}]}],
  "prs": [{"createdAt": "2026-12-10T09:00:00Z", "mergedAt": "2026-12-10T09:30:00Z"}]}'
events=$(stall_events <<<"$sortie")
check "결과 사건은 생성, 병합, Ruling, Baton만(일반 코멘트 제외)" "2026-12-10T12:00:00Z" "$(jq -r '.results | max' <<<"$events")"
at() { jq -n --arg t "$1" '$t | fromdateiso8601'; }
state() { stall_state "$(at "$1")" 7200 3600 1800 <<<"$2"; }
check "경계 안" "ok" "$(state 2026-12-10T13:59:00Z "$events")"
check "설명 글 속 표지 글자는 Sitrep이 아님" "[]" "$(jq -c '.asks' <<<"$events")"
check "일반 코멘트가 있어도 2시간이면 경계" $'boundary\t2026-12-10T12:00:00Z' "$(state 2026-12-10T14:00:00Z "$events")"

with() { jq -c --arg k "$1" --arg t "$2" '.[$k] += [$t]' <<<"$3"; }
asked=$(with asks 2026-12-10T14:01:00Z "$events")
check "Sitrep 뒤 30분 안은 기다림" $'waiting\t2026-12-10T14:01:00Z' "$(state 2026-12-10T14:20:00Z "$asked")"
check "Sitrep 뒤 30분 답 없음은 Stall" $'silent\t2026-12-10T14:01:00Z' "$(state 2026-12-10T14:31:00Z "$asked")"
replied=$(with replies 2026-12-10T14:05:00Z "$asked")
check "답이 오면 지휘 판단" $'replied\t2026-12-10T14:05:00Z' "$(state 2026-12-10T14:40:00Z "$replied")"
graced=$(with graces 2026-12-10T14:06:00Z "$replied")
check "유예 중 1시간 안" "ok" "$(state 2026-12-10T15:05:00Z "$graced")"
check "유예 중 1시간이면 다시 경계(앞 Sitrep은 셈하지 않음)" $'boundary\t2026-12-10T14:06:00Z' "$(state 2026-12-10T15:06:00Z "$graced")"
moved=$(with results 2026-12-10T14:30:00Z "$graced")
check "유예 뒤 결과 사건이면 원래 2시간 경계로" "ok" "$(state 2026-12-10T16:00:00Z "$moved")"
check "결과 사건이 없으면 ok" "ok" "$(stall_state 0 7200 3600 1800 <<<'{"results": [], "asks": [], "replies": [], "graces": []}')"

if [ "$failures" -ne 0 ]; then
  echo "실패 ${failures}건"
  exit 1
fi
echo "모두 통과"
