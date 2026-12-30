#!/usr/bin/env bash
# 단위 검사 고르기의 기준(docs/workflow.md §6.1): 단위마다 읽는 바뀐 목록, 소유 경로, 쓰는 계약 경로와 모드 판정.
# ci-gate.yml의 changes job과 tools/audesq/consumers.sh(Charter의 받는 단위 뽑기)가 이 파일 하나를 source합니다.
# 경로를 바꾸면 두 곳이 함께 바뀝니다. 시험: tools/drift/test_units.sh
#
# 모드: own(소유 경로나 단위 workflow가 바뀜), drift(계약 경로만 바뀜, push에서는 none),
#       gate(ci-gate.yml만 바뀜), none(돌지 않음).
#
# 여기의 단위는 CI 단위입니다. `app-rn`은 RN 이전(D161) 동안 `app-rn/`을 검사하는 CI 단위이고,
# 사람 쪽 단위는 app 하나라 Issue 라벨은 `to:app`입니다(unit_label). 전환 완료 뒤 지웁니다(계획 7-2-3).

# source한 쪽(ci-gate, consumers.sh, 시험)이 씁니다.
# shellcheck disable=SC2034
UNIT_NAMES="core server app app-rn writing design web"

# 단위가 보는 바뀐 목록을 출력합니다. 인자: 단위, 바뀐 목록(줄마다 경로).
unit_inputs() {
  local unit="$1" changed="$2" code_changed
  # 단위 검사(core, server, app, web)는 문서(.md)를 읽지 않으므로, .md만 바뀐 경우에는 고르지 않습니다(docs 검사만 돕니다).
  # writing은 생성 문서(.md)도 원본과 대조하므로(gen-docs --check) .md를 빼지 않습니다.
  code_changed=$(echo "$changed" | grep -vE '\.md$' || true)
  case "$unit" in
    # core/docs/(원전 근거 자료와 그 도구)는 core 검사가 읽지 않으므로 고르지 않습니다(docs 검사만 돕니다).
    core) echo "$code_changed" | grep -vE '^core/docs/' || true ;;
    # code_changed는 .md를 빼므로, web이 읽는 법적 문서 원문(docs/legal/<언어>/*.md)은 다시 넣습니다.
    # server의 옛 페이지 사본은 더 갱신하지 않으므로(D163 ⑤) server에는 넣지 않습니다.
    server) echo "$code_changed" ;;
    web) { echo "$code_changed"; echo "$changed" | grep -E '^docs/legal/[^/]+/' || true; } | grep -v '^$' || true ;;
    app | app-rn) echo "$code_changed" ;;
    # 검사기가 읽지 않는 과정 문서(CLAUDE.md, 결정, spec, 계획, 산출물)만 바뀐 것은 고르지 않습니다(docs 검사만 돕니다).
    writing) echo "$changed" | grep -vE '^docs/identity/writing/(CLAUDE\.md|decisions\.md|specs/|plans/|artifacts/)' || true ;;
    design) echo "$changed" | grep -vE '^docs/identity/design/(CLAUDE\.md|decisions\.md|specs/|plans/|artifacts/)' || true ;;
  esac
}

# 단위의 소유 경로 정규식을 출력합니다.
unit_own() {
  case "$1" in
    # core가 제공하는 계약(proto, message_keys.json, message_params.json)도 core/, proto/ 안에 있어 core 소유입니다.
    core) echo '^core/|^proto/' ;;
    server) echo '^server/' ;;
    app) echo '^app/' ;;
    app-rn) echo '^app-rn/' ;;
    writing) echo '^docs/identity/writing/' ;;
    design) echo '^docs/identity/design/' ;;
    web) echo '^web/' ;;
  esac
}

# 단위가 쓰는 계약 경로 정규식을 출력합니다. 없으면 빈 줄.
unit_contract() {
  case "$1" in
    core) echo '' ;;
    # server: proto, 메시지 키와 매개변수, IA(시드 CI의 `mlw check`가 IA 대조까지 함),
    # writing 원고, 슬롯 명세, 조사 규칙과 그 검사기(seed/convert와 `mlw check`가 읽는 content, slots, rules, tools),
    # 법적 문서 옛 페이지(#1873 2단계에서 지움)에 내장하는 design 스타일과 워드마크(`legal.css`, `logo/wordmark.svg`, server S174, #1531),
    # 셀프 테스트 참여 집계 허용 목록(web이 내는 테스트별 결과 id, D148, #1533).
    server) echo '^proto/|^core/(message_(keys|params)|evidence_(rules|sources))\.json$|^docs/identity/writing/(content|slots|rules|tools)/|^docs/ia/screens\.json$|^docs/identity/design/web/legal/legal\.css$|^docs/identity/design/logo/wordmark\.svg$|^web/social/contracts/quiz-results\.json$' ;;
    # app: REST, IA, 디자인 토큰과 컴포넌트, 슬롯 명세와 ARB 검사기(#85).
    # Flutter 앱 동결 동안(D161, 계획 2-1-3) Flutter `app`은 REST(openapi)를 받지 않습니다. 보이지 않는 API 추가는 RN(`app-rn`)만 따라잡습니다.
    # 전환 완료 뒤 7-2-3에서 openapi를 되돌립니다.
    app) echo '^docs/ia/screens\.json$|^docs/identity/design/(tokens|components|store|logo)/|^docs/identity/writing/(slots|tools|generated/store|generated/arb)/' ;;
    app-rn) echo '^server/api/openapi\.yaml$|^docs/ia/screens\.json$|^docs/identity/design/(tokens|components|store|logo)/|^docs/identity/writing/(slots|tools|generated/store|generated/arb)/' ;;
    # writing 검사기: IA, 메시지 키와 매개변수, proto(#144), design 글자 수 상한 표(슬롯 max_length 대조, W26).
    writing) echo '^docs/ia/(screens|site|toss)\.json$|^core/(message_(keys|params)|evidence_(rules|sources))\.json$|^proto/|^docs/identity/design/lengths\.md$|^docs/identity/design/store/' ;;
    # design 검사기: IA(components.py, 토스판은 toss_slots.py), writing 라운드 원고와 ui 원고의 링크 문구(lengths.py),
    # writing 용어 한자와 원전 원고의 한자(hanja_supplement.py 덮임 검사, V121).
    design) echo '^docs/ia/(screens|toss)\.json$|^docs/identity/writing/artifacts/[^/]*-round-R[0-9]+\.md$|^docs/identity/writing/content/[^/]+/ui\.yaml$|^docs/identity/writing/content/hanja\.yaml$|^docs/identity/writing/content/[^/]+/source\.yaml$' ;;
    # web: 디자인 토큰과 웹 명세(토스판 포함), 웹 IA(site.json, D146)와 토스판 IA(toss.json, D164), 토스판 화면 문구(generated/toss), writing 웹 원고와 스토어 등록정보 생성물(랜딩 앱 이름, #1342),
    # 법적 문서 원문(랜딩 사이트가 페이지로 냄, D162), server의 신년 리포트 견본 응답(토스판 시험과 시험 화면, #1919),
    # REST 계약(토스판의 가짜 server 응답을 schema와 대조하는 시험, #2100).
    web) echo '^docs/legal/[^/]+/|^docs/identity/design/(tokens|web|logo)/|^docs/ia/(site|toss)\.json$|^docs/identity/writing/generated/(web|store|social|toss)/|^core/manseryeok_cases\.json$|^server/api/(openapi\.yaml|examples/new-year-report-[^/]+\.json)$' ;;
  esac
}

# 단위의 모드를 출력합니다: own, drift, gate, none. 인자: 단위, unit_inputs 결과, 이벤트(pull_request, push 등).
unit_mode() {
  local unit="$1" list="$2" event="$3" own contract
  own=$(unit_own "$unit")
  contract=$(unit_contract "$unit")
  if echo "$list" | grep -qE "$own|^\.github/workflows/$unit\.yml$"; then
    echo own
  elif [ -n "$contract" ] && echo "$list" | grep -qE "$contract"; then
    # push에서는 drift를 돌리지 않습니다. 결과가 판정에도 Issue에도 쓰이지 않기 때문입니다.
    if [ "$event" = "push" ]; then echo none; else echo drift; fi
  elif echo "$list" | grep -qE '^\.github/workflows/ci-gate\.yml$'; then
    echo gate
  else
    echo none
  fi
}

# 단위 앞 Issue의 받는 쪽 라벨 이름(`to:<이름>`)을 출력합니다. CI 단위 `app-rn`은 사람 쪽 단위 app의 일부입니다.
unit_label() {
  case "$1" in
    app-rn) echo app ;;
    *) echo "$1" ;;
  esac
}
