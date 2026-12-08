#!/usr/bin/env bash
# AUDESQ 지휘 감시: 5분마다 두 가지를 합니다. Ledger가 닫히면 끝을 알리고 멈춥니다.
# 1. Stall: Sortie 라벨이 붙은 Issue와 PR의 마지막 갱신 시각(생성, 커밋, 코멘트, 병합, 닫힘)을 보고,
#    진척 없이 2시간이 지나면 한 번 알립니다.
# 2. drift 편입: ci-gate가 자동으로 연 drift Issue(tools/drift/drift.sh) 가운데 원인 PR에 `audesq:AQn` 라벨이 있는 것에
#    `audesq`, `audesq:AQn` 라벨과 머리 줄을 붙여 Frago로 만듭니다(README §3.1). 받는 단위의 감시가 그 라벨로 알아챕니다.
# 사용: stall-watch.sh AQ1 <상태 폴더>
# DRY_RUN=1이면 drift 편입에서 라벨과 코멘트를 쓰지 않고 할 일만 출력합니다.
set -u
REPO=june20516/myungli-diary
INTERVAL=300
LIMIT=7200

gh_t() { perl -e 'alarm shift @ARGV; exec @ARGV' 90 gh "$@"; }

# 마지막 진척 시각(ISO)을 출력합니다.
last_progress() {
  local issues prs
  issues=$(gh_t issue list -R "$REPO" --label "audesq:$AQ" --state all --limit 100 --json updatedAt --jq '[.[].updatedAt] | max // ""') || return 1
  prs=$(gh_t pr list -R "$REPO" --label "audesq:$AQ" --state all --limit 100 --json updatedAt --jq '[.[].updatedAt] | max // ""') || return 1
  printf '%s\n%s\n' "$issues" "$prs" | grep -v '^$' | sort | tail -1
}

track_open() {
  gh_t issue list -R "$REPO" --label "audesq:ledger" --label "audesq:$AQ" --state open --json number --jq 'length'
}

ledger_number() {
  gh_t issue list -R "$REPO" --label "audesq:ledger" --label "audesq:$AQ" --state all --limit 1 --json number --jq '.[0].number // ""'
}

# drift Issue 제목 "[drift] <단위>: PR #<번호> ..."에서 원인 PR 번호를 꺼냅니다. 형식이 다르면 빈 줄.
drift_source_pr() {
  sed -nE 's/^\[drift\] [a-z]+: PR #([0-9]+) .*/\1/p' <<<"$1"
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
    if last=$(last_progress 2>/dev/null) && [ -n "$last" ]; then
      idle=$(( $(date -u +%s) - $(date -j -u -f '%Y-%m-%dT%H:%M:%SZ' "$last" +%s) ))
      if [ "$idle" -ge "$LIMIT" ] && [ "$(cat "$STATE_DIR/alerted" 2>/dev/null)" != "$last" ]; then
        echo "$AQ Stall: 마지막 진척 $last 뒤로 $((idle / 60))분째 진척이 없습니다. 원인을 정리해 사용자에게 보고하고 멈춥니다."
        echo "$last" > "$STATE_DIR/alerted"
      fi
    fi
    sleep "$INTERVAL"
  done
}

# 직접 실행할 때만 감시를 돌립니다(source하면 함수만 읽어 시험할 수 있음).
if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
fi
