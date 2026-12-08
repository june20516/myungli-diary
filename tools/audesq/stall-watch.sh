#!/usr/bin/env bash
# AUDESQ Stall 감시(지휘): 5분마다 Sortie 라벨이 붙은 Issue와 PR의 마지막 갱신 시각(생성, 커밋, 코멘트, 병합, 닫힘)을 보고,
# 진척 없이 2시간이 지나면(Stall) 한 번 알립니다. Ledger가 닫히면 끝을 알리고 멈춥니다.
# 사용: stall-watch.sh AQ1 <상태 폴더>
set -u
REPO=june20516/myungli-diary
AQ=${1:?AQ 번호}
STATE_DIR=${2:?state dir}
INTERVAL=300
LIMIT=7200
mkdir -p "$STATE_DIR"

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

while true; do
  if [ "$(track_open 2>/dev/null)" = "0" ]; then
    echo "$AQ 끝: Ledger가 닫혔습니다. Stall 감시를 멈춥니다."
    exit 0
  fi
  if last=$(last_progress 2>/dev/null) && [ -n "$last" ]; then
    idle=$(( $(date -u +%s) - $(date -j -u -f '%Y-%m-%dT%H:%M:%SZ' "$last" +%s) ))
    if [ "$idle" -ge "$LIMIT" ] && [ "$(cat "$STATE_DIR/alerted" 2>/dev/null)" != "$last" ]; then
      echo "$AQ Stall: 마지막 진척 $last 뒤로 $((idle / 60))분째 진척이 없습니다. 원인을 정리해 사용자에게 보고하고 멈춥니다."
      echo "$last" > "$STATE_DIR/alerted"
    fi
  fi
  sleep "$INTERVAL"
done
