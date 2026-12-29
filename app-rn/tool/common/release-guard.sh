# shellcheck shell=bash
# 출시 guard(계획 6-2, D141). 업로드 스크립트와 OTA 게시가 source합니다.
#
# 환경은 인자로 받지 않고 산출물 안의 값으로 가립니다. 인자는 실제 빌드와 어긋날 수 있습니다.
# prod이면 main의 승격 커밋이고 고친 것이 없어야 하며, staging과 개발용 표지가 없어야 합니다.

release_guard_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=staging-markers.sh
source "$release_guard_root/tool/common/staging-markers.sh"

guard_fail() {
  echo "$1" >&2
  return 1
}

# 앱 설정(JSON 파일)의 server 주소가 어느 환경인지 출력합니다.
env_of_app_config() {
  local config="$1" env url
  url="$(jq -r '.extra.apiBaseUrl // empty' "$config")" || return 1
  for env in prod staging; do
    if [[ -n "$url" && "$url" == "$(jq -r .API_BASE_URL "$release_guard_root/config/env/$env.json")" ]]; then
      echo "$env"
      return
    fi
  done
  guard_fail "앱 설정의 server 주소가 prod도 staging도 아닙니다: ${url:-없음}"
}

# prod는 main의 승격 커밋에서만 냅니다. 원격과 같은 커밋인지까지 봅니다.
require_promoted_commit() {
  local git=(git -C "$release_guard_root") branch
  branch="$("${git[@]}" rev-parse --abbrev-ref HEAD)" || return 1
  [[ "$branch" == main ]] ||
    guard_fail "prod는 main의 승격 커밋에서만 냅니다(D141). 현재 브랜치: $branch" || return 1
  "${git[@]}" fetch -q origin main || return 1
  [[ "$("${git[@]}" rev-parse HEAD)" == "$("${git[@]}" rev-parse origin/main)" ]] ||
    guard_fail "main이 origin/main과 다릅니다. 받은 뒤 다시 만듭니다." || return 1
  [[ -z "$("${git[@]}" status --porcelain)" ]] ||
    guard_fail "commit하지 않은 변경이 있습니다."
}

# 산출물을 내도 되는지 봅니다. 되면 환경을 출력합니다.
#   guard_release <앱 설정 JSON> <OTA 채널> <JS 번들이나 폴더>
guard_release() {
  local config="$1" channel="$2" bundle="$3" env
  env="$(env_of_app_config "$config")" || return 1
  [[ "$channel" == "$env" ]] ||
    guard_fail "OTA 채널(${channel:-없음})이 환경(${env})과 다릅니다." || return 1
  [[ -s "$bundle" ]] || guard_fail "JS 번들이 없습니다: $bundle" || return 1
  if grep -q appCheckDebugToken "$config"; then
    guard_fail "앱 설정에 App Check debug 토큰이 있습니다." || return 1
  fi
  if [[ "$env" == prod ]]; then
    require_promoted_commit || return 1
    reject_staging_markers "$config" "$bundle" >&2 || return 1
  fi
  echo "$env"
}

# staging 빌드는 내부 트랙에만 올립니다. 다른 트랙은 시험하는 사람 밖으로 나갈 수 있습니다.
#   require_track_for_env <환경> <Play 트랙>
require_track_for_env() {
  local env="$1" track="$2"
  [[ "$env" == prod || "$track" == internal ]] ||
    guard_fail "$env 빌드는 internal 트랙에만 올립니다. 받은 트랙: $track"
}

# 민감한 API의 class와, 그것을 참조하는 앱의 Info.plist에 있어야 하는 이유 문구.
# 쓰지 않아도 라이브러리가 참조하면 App Store Connect가 처리 단계에서 거부합니다(90683, 빌드 20).
ios_purpose_strings=(
  PHPhotoLibrary:NSPhotoLibraryUsageDescription
  PHAsset:NSPhotoLibraryUsageDescription
  AVCaptureDevice:NSCameraUsageDescription
  CNContactStore:NSContactsUsageDescription
  CLLocationManager:NSLocationWhenInUseUsageDescription
  ATTrackingManager:NSUserTrackingUsageDescription
)

# iOS 앱에 필요한 이유 문구가 모두 있는지 봅니다.
#   require_ios_purpose_strings <app.app>
require_ios_purpose_strings() {
  local app="$1" symbols="" framework pair class key missing=0
  symbols="$(nm -u "$app/$(basename "$app" .app)")" || return 1
  for framework in "$app"/Frameworks/*.framework; do
    [[ -d "$framework" ]] || continue
    symbols+=$'\n'"$(nm -u "$framework/$(basename "$framework" .framework)")" || return 1
  done
  for pair in "${ios_purpose_strings[@]}"; do
    class="${pair%%:*}" key="${pair#*:}"
    grep -qE "_OBJC_CLASS_\\\$_${class}\$" <<<"$symbols" || continue
    [[ -n "$(plutil -extract "$key" raw "$app/Info.plist" 2>/dev/null)" ]] && continue
    echo "앱이 ${class}를 참조하는데 Info.plist에 ${key}가 없습니다." >&2
    missing=1
  done
  return "$missing"
}
