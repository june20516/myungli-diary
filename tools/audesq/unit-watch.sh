#!/usr/bin/env bash
# AUDESQ 단위 감시: 3분마다 자기 Frago(README §1), 자기 PR(검사와 리뷰), Ledger의 새 코멘트를 비교해 바뀐 것만 한 줄씩 출력합니다.
# 출력 한 줄이 단위 세션의 알림 하나가 됩니다. 사용: unit-watch.sh <단위> <AQ 번호> <상태 폴더>  예: unit-watch.sh web AQ1 "$TMPDIR/audesq-web"
# 띄울 때마다(Monitor 30분 만료로 다시 띄우므로 약 30분마다) 되살리기 안내 줄을 냅니다. 맥락이 요약돼 Sortie 참여 사실을 잃어도 이 줄로 README §9 순서를 다시 시작합니다.
# 단위 이름은 라벨 to:<단위>와 브랜치 앞머리 <단위>/에 씁니다(root, core, server, app, web, writing, design).
set -u
REPO=june20516/myungli-diary
UNIT=${1:?unit}
AQ=${2:?AQ 번호}
STATE_DIR=${3:?state dir}
INTERVAL=180
mkdir -p "$STATE_DIR"

# gh가 멈춰도(화면 잠금 중 키체인 등) 실패로 셀 수 있게 시간 제한을 둡니다(tools/repo-watch/watch.sh와 같은 방식).
gh_t() { perl -e 'alarm shift @ARGV; exec @ARGV' 90 gh "$@"; }

snapshot() {
  local out
  out=$({
    # 자기 Frago와 Ledger. 코멘트 수가 바뀌면 새 줄이 됩니다.
    gh_t issue list -R "$REPO" --label audesq --state all --limit 50 \
      --json number,state,title,labels,comments \
      --jq ".[] | select([.labels[].name] | (index(\"to:$UNIT\") or index(\"audesq:ledger\"))) |
            \"Issue #\(.number) \(.state) 코멘트 \(.comments | length) \(.title)\"" &&
    # 자기 PR. 검사 묶음 상태와 리뷰, 코멘트 수.
    gh_t pr list -R "$REPO" --label audesq --state all --limit 30 \
      --json number,state,title,headRefName,statusCheckRollup,reviews,comments \
      --jq ".[] | select(.headRefName | startswith(\"$UNIT/\")) |
            ([.statusCheckRollup[]? | (.conclusion // .state // \"\")] as \$c |
             if (\$c | length) == 0 then \"없음(충돌이면 CI가 돌지 않음)\"
             elif any(\$c[]; . == \"FAILURE\" or . == \"ERROR\" or . == \"CANCELLED\" or . == \"TIMED_OUT\") then \"실패\"
             elif any(\$c[]; . == \"\" or . == \"PENDING\" or . == \"IN_PROGRESS\" or . == \"QUEUED\" or . == \"EXPECTED\") then \"도는 중\"
             else \"통과\" end) as \$checks |
            \"PR #\(.number) \(.state) 검사 \(\$checks) 리뷰 \(.reviews | length) 코멘트 \(.comments | length) \(.title)\""
  } 2>/dev/null) || return 1
  printf '%s\n' "$out" | sort -u
}

remind() {
  echo "AUDESQ $AQ 참여 중($UNIT): 맥락이 요약됐다면 tools/audesq/README.md §9 순서(README, Ledger, 자기 Issue 체크 목록, 자기 PR)로 되살리고 이어 갑니다."
}

[ -f "$STATE_DIR/prev" ] || snapshot > "$STATE_DIR/prev"
remind
fails=0
while true; do
  sleep "$INTERVAL"
  if ! cur=$(snapshot); then
    fails=$((fails + 1))
    [ "$fails" -eq 5 ] && echo "감시 오류: gh 조회가 5번 연달아 실패했습니다. 복구 전까지 변화를 알 수 없습니다."
    continue
  fi
  [ "$fails" -ge 5 ] && echo "감시 복구: gh 조회가 다시 됩니다."
  fails=0
  comm -13 "$STATE_DIR/prev" <(printf '%s\n' "$cur") | sed 's/^/변화: /'
  sort -u "$STATE_DIR/prev" <(printf '%s\n' "$cur") > "$STATE_DIR/prev.next" && mv "$STATE_DIR/prev.next" "$STATE_DIR/prev"
done
