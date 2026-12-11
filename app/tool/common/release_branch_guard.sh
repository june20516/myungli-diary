# shellcheck shell=bash
# 스토어 업로드 스크립트가 source하는 helper입니다(#1285, D141, spec 2026-11-19-branch-split-design §6).
# 출시 빌드(prod 설정)는 main의 승격 커밋에서만 만들고 올립니다. 업로드 스크립트는 올릴 빌드가
# prod 설정이면 현재 브랜치가 main인지 보고, 아니면 멈춥니다. 설정을 가리지 못한 빌드(none)도 멈춥니다.
#
# 설정은 빌드 산출물의 Dart AOT 바이너리(Android libapp.so, iOS App.framework/App)에 들어간
# API_BASE_URL로 가립니다. 업로드 때 따로 받는 인자는 실제 빌드와 어긋날 수 있어 쓰지 않습니다.
# 기준 값은 config/env/<staging|prod>.json(A97)에서 읽습니다. 필요: jq, git.

# 이 파일을 source한 스크립트의 app/ 디렉터리 기준 경로입니다.
release_guard_app_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# Dart 바이너리가 어느 환경 파일로 빌드됐는지 출력합니다: prod, staging, none(환경 파일 없음).
#
# 주소는 문자열 전체로 맞춥니다. 바이너리에는 그 주소로 시작하는 다른 문자열도 들어갈 수 있어서입니다
# (예 fake server의 problem type `https://api.myungli-diary.app/problems`, #1570). 그래서 주소 바로
# 뒤에 URL 글자가 이어지면 맞지 않는 것으로 봅니다. 두 환경이 함께 맞으면 판단하지 않고 실패합니다.
store_build_env() {
  local dart_binary="$1" env url matched=()
  for env in prod staging; do
    url="$(jq -r '.API_BASE_URL // empty' "$release_guard_app_dir/config/env/$env.json")" || return 1
    if [[ -z "$url" ]]; then
      echo "config/env/$env.json에 API_BASE_URL이 없습니다." >&2
      return 1
    fi
    if LC_ALL=C grep -qaE "$(release_guard_regex_quote "$url")([^][A-Za-z0-9._~:/?#@!\$&'()*+,;=%-]|\$)" "$dart_binary"; then
      matched+=("$env")
    fi
  done
  case "${#matched[@]}" in
    0) echo none ;;
    1) echo "${matched[0]}" ;;
    *)
      echo "Dart 바이너리에 prod와 staging API_BASE_URL이 모두 있어 설정을 가리지 못합니다: $dart_binary" >&2
      return 1
      ;;
  esac
}

# 확장 정규식에서 글자 그대로 맞도록 특수 문자를 escape합니다.
release_guard_regex_quote() {
  printf '%s' "$1" | sed 's/[][\.^$*+?(){}|]/\\&/g'
}

# 스토어에 올려도 되는 빌드인지 봅니다. 판별한 환경을 출력합니다.
# 스토어 빌드는 늘 prod나 staging 환경 파일로 만들므로, 설정을 가리지 못하면(none) 실패합니다(AQ3-R3).
# 그렇지 않으면 prod 바이너리에서 주소를 놓쳤을 때 main 확인이 소리 없이 풀립니다.
# prod 빌드면 현재 브랜치가 main인지 확인하고, 아니면 실패합니다.
require_main_for_prod_build() {
  local dart_binary="$1" env branch
  env="$(store_build_env "$dart_binary")" || return 1
  if [[ "$env" == none ]]; then
    echo "Dart 바이너리에서 prod나 staging API_BASE_URL을 찾지 못해 올리지 않습니다." >&2
    echo "스토어 빌드는 --dart-define-from-file=config/env/<staging|prod>.json으로 만듭니다: $dart_binary" >&2
    return 1
  fi
  if [[ "$env" == prod ]]; then
    branch="$(git -C "$release_guard_app_dir" rev-parse --abbrev-ref HEAD)" || return 1
    if [[ "$branch" != main ]]; then
      echo "prod 설정 빌드는 main의 승격 커밋에서만 만들어 올립니다(D141). 현재 브랜치: $branch" >&2
      return 1
    fi
  fi
  echo "$env"
}
