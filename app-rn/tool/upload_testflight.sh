#!/usr/bin/env bash
# iOS archive를 App Store Connect(TestFlight)에 올립니다(A103, #1285). 어디서 실행해도 됩니다.
#
#   tool/upload_testflight.sh [archive]   # archive 기본값 .local/release/ios.xcarchive
#
# `tool/build_release.sh`가 만든 archive를 바로 올립니다. IPA의 서명, 권한 확인은 그 스크립트가 먼저 합니다.
# 인증은 App Store Connect API Admin 팀 키(로컬 값 K18)라 Xcode 계정 로그인에 기대지 않습니다.
# 키 파일은 경로로만 넘기고 내용을 읽거나 출력하지 않습니다(D98).
# 올리기 전에 출시 guard(tool/common/release-guard.sh)를 통과해야 합니다.
# 필요: Xcode(xcodebuild, plutil), jq, git.
set -euo pipefail

if [[ $# -gt 1 ]]; then
  echo "사용: tool/upload_testflight.sh [archive]" >&2
  exit 2
fi

# 인자로 받은 archive는 부른 곳 기준 경로라 app-rn/으로 옮기기 전에 절대 경로로 바꿉니다.
if [[ $# -eq 1 ]]; then
  archive="$(cd "$1" && pwd)" || { echo "archive가 없습니다: $1" >&2; exit 2; }
fi
app_dir="$(cd "$(dirname "$0")/.." && pwd)"
cd "$app_dir"
# shellcheck source=common/release-guard.sh
source tool/common/release-guard.sh

archive="${archive:-.local/release/ios.xcarchive}"
app_bundle="$archive/Products/Applications/app.app"
key_path="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/shared/appstore-connect-admin.p8"

[[ -d "$app_bundle" ]] || { echo "archive에 app.app이 없습니다: $archive" >&2; exit 2; }
[[ -f "$key_path" ]] || { echo "App Store Connect 키(K18)가 없습니다: $key_path" >&2; exit 3; }
for tool in xcodebuild plutil jq git; do
  command -v "$tool" >/dev/null || { echo "${tool}이 없습니다." >&2; exit 3; }
done

channel="$(plutil -extract EXUpdatesRequestHeaders.expo-channel-name raw "$app_bundle/Expo.plist")"
build_env="$(guard_release "$app_bundle/EXConstants.bundle/app.config" "$channel" "$app_bundle/main.jsbundle")"
require_ios_purpose_strings "$app_bundle"
build_number="$(plutil -extract CFBundleVersion raw "$app_bundle/Info.plist")"
echo "빌드 설정: $build_env, CFBundleVersion: $build_number"

work_dir="$(mktemp -d)"
trap 'rm -rf "$work_dir"' EXIT
cp tool/release/ExportOptions.plist "$work_dir/ExportOptionsUpload.plist"
plutil -replace destination -string upload "$work_dir/ExportOptionsUpload.plist"

xcodebuild -exportArchive -archivePath "$archive" \
  -exportOptionsPlist "$work_dir/ExportOptionsUpload.plist" -exportPath "$work_dir/upload" \
  -allowProvisioningUpdates \
  -authenticationKeyPath "$key_path" \
  -authenticationKeyID LKGA94F3KB -authenticationKeyIssuerID 0c874e33-b32a-426a-b5a5-a8da26e5e8bf
echo "App Store Connect에 빌드 ${build_number}를 올렸습니다(${build_env}). TestFlight 처리는 몇 분 걸립니다."
