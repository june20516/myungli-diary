#!/usr/bin/env bash
# AUDESQ 지휘 감시: 5분마다 아래를 합니다. Ledger가 닫히면 끝을 알리고 멈춥니다.
# 1. Stall(README §6): 결과 사건(PR 열림과 병합, Issue 생성과 닫힘, Ruling, `audesq-baton`, `audesq-hold` 코멘트)만 진척으로 셉니다.
#    커밋과 일반 코멘트는 세지 않습니다. 경계(2시간, Ledger에 그 뒤 `audesq-grace`가 있으면 유예라 1시간)에 걸리면
#    Sitrep을 보내라고 알리고, Sitrep(`audesq-sitrep`) 뒤 30분 안에 답(`audesq-sitrep-reply`)이 없으면 Stall을,
#    답이 오면 판단하라고 알립니다. 지휘의 Sitrep과 판단은 사람 손이 아니라 지휘 세션이 합니다.
# 2. drift 편입: ci-gate가 자동으로 연 drift Issue(tools/drift/drift.sh) 가운데 원인 PR에 `audesq:AQn` 라벨이 있는 것에
#    `audesq`, `audesq:AQn` 라벨과 머리 줄을 붙여 Frago로 만듭니다(README §3.1). 받는 단위의 감시가 그 라벨로 알아챕니다.
# 3. 맡을 세션 없는 Frago: 열린 Frago의 받는 단위(`to:<단위>`)가 참여 단위(README §2)가 아니면 Frago마다 한 번 알립니다.
#    편입한 drift도 여기서 걸립니다. 지휘는 그 단위를 Muster로 더하거나(README §2.1) Command ruling으로 범위를 정합니다.
# 4. 답 없는 Uplink: Ledger의 Uplink 가운데 "답하는 Uplink"로 그 번호를 적은 Command ruling이 없는 것이
#    10분을 넘으면 번호마다 한 번 알립니다.
# 5. staging 실패: Sortie PR의 병합 커밋에서 staging push로 돈 workflow(ci-gate 밖 단위 workflow 포함, 예 app의 e2e-android)가
#    실패하면 run마다 한 번 알립니다. ci-gate가 통과해도 단위 workflow는 따로 실패할 수 있습니다(AQ3).
# 사용: stall-watch.sh AQ1 <상태 폴더>
# DRY_RUN=1이면 drift 편입에서 라벨과 코멘트를 쓰지 않고 할 일만 출력합니다.
# source하면 함수만 읽습니다. JSON을 받는 함수(participants, unanswered_uplinks, orphan_fragos, failed_staging_runs, stall_events, stall_state)는
# test_stall_watch.sh가 시험합니다.
set -u
REPO=june20516/myungli-diary
INTERVAL=300
LIMIT=7200
GRACE_LIMIT=3600
SITREP_LIMIT=1800
UPLINK_LIMIT=600
UNIT_NAMES='core|server|app|web|writing|design'

gh_t() { perl -e 'alarm shift @ARGV; exec @ARGV' 90 gh "$@"; }

# Sortie Issue와 PR 목록에서 Stall 판정 사건을 모읍니다.
# 입력: {"issues": [{createdAt, closedAt, comments: [{body, createdAt}]}], "prs": [{createdAt, mergedAt}]}
# 출력: {"results": [시각], "asks": [시각], "replies": [시각], "graces": [시각]}
# 새 표지(baton, hold, sitrep, sitrep-reply, grace)는 줄 맨 앞에 있을 때만 셉니다(설명 글 속 표지 글자는 셈하지 않음).
stall_events() {
  jq -c '
    [.issues[].comments[]] as $cs |
    {results: ([.issues[] | .createdAt, (.closedAt // empty)]
               + [.prs[] | .createdAt, (.mergedAt // empty)]
               + [$cs[] | select(.body | test("audesq-ruling") or test("(?m)^<!-- audesq-(baton|hold) -->")) | .createdAt]),
     asks: [$cs[] | select(.body | test("(?m)^<!-- audesq-sitrep -->")) | .createdAt],
     replies: [$cs[] | select(.body | test("(?m)^<!-- audesq-sitrep-reply -->")) | .createdAt],
     graces: [$cs[] | select(.body | test("(?m)^<!-- audesq-grace -->")) | .createdAt]}'
}

# Stall 판정을 한 줄로 출력합니다. 입력: stall_events. 인자: 지금(epoch 초), 경계 초, 유예 경계 초, Sitrep 답 기다림 초.
#   ok                 경계 안
#   boundary<TAB>기준  경계를 넘었고 기준 시각 뒤 Sitrep이 없음(지휘가 보냄)
#   waiting<TAB>Sitrep  Sitrep 뒤 답을 기다리는 중
#   silent<TAB>Sitrep   Sitrep 뒤 답 없이 기다림이 지남(Stall)
#   replied<TAB>답      답이 왔고 지휘의 판단(유예 또는 Stall)이 아직 없음
# 기준은 마지막 결과 사건이고, 그 뒤 유예(`audesq-grace`)가 있으면 유예 시각이며 경계는 유예 경계입니다.
stall_state() {
  jq -r --argjson now "$1" --argjson limit "$2" --argjson grace_limit "$3" --argjson wait "$4" '
    def t: fromdateiso8601;
    (.results | max) as $last |
    if $last == null then "ok" else
    ([.graces[] | select(t > ($last | t))] | max) as $grace |
    ($grace // $last) as $base |
    (if $grace then $grace_limit else $limit end) as $lim |
    if ($now - ($base | t)) < $lim then "ok" else
    ([.asks[] | select(t > ($base | t))] | min) as $ask |
    if $ask == null then "boundary\t\($base)" else
    ([.replies[] | select(t > ($ask | t))] | min) as $reply |
    if $reply != null then "replied\t\($reply)"
    elif ($now - ($ask | t)) >= $wait then "silent\t\($ask)"
    else "waiting\t\($ask)" end
    end end end'
}

track_open() {
  gh_t issue list -R "$REPO" --label "audesq:ledger" --label "audesq:$AQ" --state open --json number --jq 'length'
}

ledger_number() {
  gh_t issue list -R "$REPO" --label "audesq:ledger" --label "audesq:$AQ" --state all --limit 1 --json number --jq '.[0].number // ""'
}

# Ledger(본문과 코멘트) JSON을 출력합니다.
ledger_json() {
  gh_t issue view "$1" -R "$REPO" --json body,comments
}

# 참여 단위를 한 줄에 하나씩 출력합니다. 입력: ledger_json.
# 진행 중에 단위를 더한 Command ruling의 `참여 단위:` 줄(마지막 것)이 있으면 그것을, 없으면 Charter의 "## 참여 단위" 다음 줄을 씁니다.
participants() {
  jq -r --arg names "$UNIT_NAMES" '
    def units: [scan("\\b(" + $names + ")\\b") | .[0]] | unique | .[];
    ([.comments[].body | select(test("audesq-ruling")) | capture("(?m)^참여 단위: (?<u>.*)$").u] | last) as $ruled |
    if $ruled then ($ruled | units)
    else ((.body // "") | capture("(?m)^## 참여 단위[ \t]*\n(?<u>[^\n]*)").u // "" | units)
    end'
}

# 답 없는 Uplink를 "번호<TAB>올린 시각"으로 출력합니다. 입력: ledger_json. 인자: 지금(epoch 초), 최소 경과 초.
unanswered_uplinks() {
  jq -r --argjson now "$1" --argjson min "$2" '
    [.comments[] | select(.body | test("audesq-ruling"))] as $rulings |
    [$rulings[].body | capture("(?m)^답하는 Uplink: (?<u>.*)$").u | scan("AQ[0-9]+-[A-Z]+[0-9]+")] as $answered |
    $rulings[] | select(.body | test("(?m)^종류: Uplink[ \t]*$")) |
    (.body | capture("(?m)^번호: (?<n>[^ \t\n]+)").n) as $n |
    select(($answered | any(. == $n)) | not) |
    select(($now - (.createdAt | fromdateiso8601)) >= $min) |
    "\($n)\t\(.createdAt)"'
}

# 받는 단위가 참여 단위가 아닌 열린 Frago를 "번호<TAB>단위<TAB>제목"으로 출력합니다.
# 입력: Sortie 라벨 Issue 목록 JSON(number, title, labels). 인자: 참여 단위를 공백으로 이은 문자열.
orphan_fragos() {
  jq -r --arg joined "$1" '
    ($joined | split(" ") | map(select(. != ""))) as $joined_units |
    .[] | [.labels[].name] as $labels |
    select($labels | index("audesq:ledger") | not) |
    ($labels[] | select(startswith("to:")) | ltrimstr("to:")) as $unit |
    select($unit != "root" and ($joined_units | index($unit) | not)) |
    "\(.number)\t\($unit)\t\(.title)"'
}

# Sortie PR 병합 커밋에서 실패한 staging run을 "run 번호<TAB>workflow<TAB>커밋 앞 7자"로 출력합니다.
# 입력: run 목록 JSON(databaseId, headSha, conclusion, workflowName). 인자: 병합 커밋 sha를 공백으로 이은 문자열.
failed_staging_runs() {
  jq -r --arg joined "$1" '
    ($joined | split(" ") | map(select(. != ""))) as $shas |
    .[] | .headSha as $sha | select(.conclusion == "failure" and ($shas | index($sha) != null)) |
    "\(.databaseId)\t\(.workflowName)\t\(.headSha[0:7])"'
}

# 한 번만 알릴 것을 상태 폴더의 표시 파일로 거릅니다. 처음이면 0(참)을 돌려줍니다.
first_time() {
  local mark="$STATE_DIR/once-$1"
  [ -e "$mark" ] && return 1
  : > "$mark"
}

# drift Issue 제목 "[drift] <단위>: PR #<번호> ..."에서 원인 PR 번호를 꺼냅니다. 형식이 다르면 빈 줄.
drift_source_pr() {
  sed -nE 's/^\[drift\] [a-z-]+: PR #([0-9]+) .*/\1/p' <<<"$1"
}

# 아직 audesq 라벨이 없는 열린 drift Issue를 "번호<TAB>제목"으로 출력합니다.
unadopted_drifts() {
  gh_t issue list -R "$REPO" --label drift --state open --limit 50 --json number,title,labels \
    --jq '.[] | select([.labels[].name] | index("audesq") | not) | "\(.number)\t\(.title)"'
}

pr_in_sortie() {
  gh_t pr view "$1" -R "$REPO" --json labels --jq "[.labels[].name] | index(\"audesq:$AQ\") != null"
}

adopt_drifts() {
  local ledger number title pr
  ledger=$(ledger_number) || return 1
  while IFS=$'\t' read -r number title; do
    [ -n "$number" ] || continue
    pr=$(drift_source_pr "$title")
    [ -n "$pr" ] || continue
    [ "$(pr_in_sortie "$pr" 2>/dev/null)" = "true" ] || continue
    if [ "${DRY_RUN:-0}" = "1" ]; then
      echo "$AQ drift 편입(DRY_RUN): #$number ← PR #$pr"
      continue
    fi
    gh_t issue edit "$number" -R "$REPO" --add-label "audesq,audesq:$AQ" >/dev/null || continue
    gh_t issue comment "$number" -R "$REPO" --body "> **AUDESQ $AQ** Sortie 항목입니다. Ledger #$ledger

지휘 감시가 이 drift Issue를 Frago로 편입했습니다(원인 PR #$pr). 받는 단위는 자기 Frago처럼 처리합니다. 맞춘 PR 본문에는 drift 규칙대로 \`Closes\`가 아니라 \`참고 #$number\`를 적고, 이 Issue는 자동으로 닫힙니다. 같은 일을 맡은 Frago가 따로 있으면 그 PR에서 함께 \`참고 #$number\`로 남깁니다." >/dev/null
    echo "$AQ drift 편입: #$number ← PR #$pr"
  done < <(unadopted_drifts)
}

# 참여 단위가 아닌 단위 앞 Frago와 답 없는 Uplink를 알립니다.
check_orders() {
  local ledger json joined issues number unit title uplink at
  ledger=$(ledger_number) || return 1
  [ -n "$ledger" ] || return 0
  json=$(ledger_json "$ledger") || return 1
  joined=$(participants <<<"$json" | tr '\n' ' ')
  issues=$(gh_t issue list -R "$REPO" --label "audesq:$AQ" --state open --limit 100 --json number,title,labels) || return 1
  while IFS=$'\t' read -r number unit title; do
    [ -n "$number" ] || continue
    first_time "orphan-$number" &&
      echo "$AQ 맡을 세션 없음: Frago #$number(to:$unit)의 받는 단위가 참여 단위(${joined% })가 아닙니다. Muster로 더하거나(README §2.1) Command ruling으로 범위를 정합니다. $title"
  done < <(orphan_fragos "$joined" <<<"$issues")
  while IFS=$'\t' read -r uplink at; do
    [ -n "$uplink" ] || continue
    first_time "uplink-$uplink" &&
      echo "$AQ 답 없는 Uplink: $uplink($at)에 Command ruling이 없습니다. 답하는 Uplink 칸에 번호를 적어 답합니다."
  done < <(unanswered_uplinks "$(date -u +%s)" "$UPLINK_LIMIT" <<<"$json")
  check_staging_runs
}

# 결과 사건으로 Stall 경계, Sitrep 무응답, Sitrep 답을 알립니다(README §6).
check_stall() {
  local issues prs state kind at
  issues=$(gh_t issue list -R "$REPO" --label "audesq:$AQ" --state all --limit 100 --json createdAt,closedAt,comments) || return 1
  prs=$(gh_t pr list -R "$REPO" --label "audesq:$AQ" --state all --limit 100 --json createdAt,mergedAt) || return 1
  state=$(jq -n --argjson issues "$issues" --argjson prs "$prs" '{issues: $issues, prs: $prs}' | stall_events |
    stall_state "$(date -u +%s)" "$LIMIT" "$GRACE_LIMIT" "$SITREP_LIMIT") || return 1
  IFS=$'\t' read -r kind at <<<"$state"
  case "$kind" in
    boundary) first_time "boundary-$at" &&
      echo "$AQ Stall 경계: 기준 $at 뒤로 결과 사건이 없습니다. 진척 없는 단위의 Frago에 Sitrep을 보냅니다(README §6)." ;;
    silent) first_time "silent-$at" &&
      echo "$AQ Stall: Sitrep($at) 뒤 30분 동안 답이 없습니다. 원인을 정리해 사용자에게 보고하고 멈춥니다." ;;
    replied) first_time "replied-$at" &&
      echo "$AQ Sitrep 답($at): 수긍하면 Ledger에 audesq-grace로 유예를 남기고, 아니면 Stall로 보고합니다." ;;
  esac
}

# Sortie PR 병합 뒤 staging에서 실패한 workflow를 알립니다.
check_staging_runs() {
  local shas runs run workflow sha
  shas=$(gh_t pr list -R "$REPO" --label "audesq:$AQ" --state merged --limit 100 --json mergeCommit \
    --jq '[.[].mergeCommit.oid // empty] | join(" ")') || return 1
  [ -n "$shas" ] || return 0
  runs=$(gh_t run list -R "$REPO" --branch staging --event push --limit 60 \
    --json databaseId,headSha,conclusion,workflowName) || return 1
  while IFS=$'\t' read -r run workflow sha; do
    [ -n "$run" ] || continue
    first_time "run-$run" &&
      echo "$AQ staging 실패: $workflow(run $run, 커밋 $sha)가 Sortie PR 병합 뒤 실패했습니다. Endstate 확인 전에 원인을 가립니다."
  done < <(failed_staging_runs "$shas" <<<"$runs")
}

main() {
  AQ=${1:?AQ 번호}
  STATE_DIR=${2:?state dir}
  mkdir -p "$STATE_DIR"
  while true; do
    if [ "$(track_open 2>/dev/null)" = "0" ]; then
      echo "$AQ 끝: Ledger가 닫혔습니다. Stall 감시를 멈춥니다."
      exit 0
    fi
    adopt_drifts 2>/dev/null
    check_orders 2>/dev/null
    check_stall 2>/dev/null
    sleep "$INTERVAL"
  done
}

# 직접 실행할 때만 감시를 돌립니다(source하면 함수만 읽어 시험할 수 있음).
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
fi
