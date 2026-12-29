#!/usr/bin/env bash
# 스토어에 낼 빌드를 만들고 확인합니다. 올리지는 않습니다.
#
#   tool/build_release.sh <staging|prod> <android|ios>
#
# 결과는 .local/release/의 android.aab나 ios.xcarchive이고, JS source map은 저장소 밖에 보관합니다(A105).
# 빌드 번호(app.config.ts의 BUILD_NUMBER)가 커밋 하나를 가리키도록, 고친 것이 남아 있으면 멈춥니다(A104).
# prod는 main의 승격 커밋에서만 만듭니다(D141). iOS와 Android를 동시에 돌리지 않습니다.
# 필요: 업로드 키(K1), App Store Connect 키(K18), Firebase 설정(K5).
set -euo pipefail
cd "$(dirname "$0")/.."
# shellcheck source=common/release-guard.sh
source tool/common/release-guard.sh

env="${1:-}" platform="${2:-}"
case "$env/$platform" in staging/android | staging/ios | prod/android | prod/ios) ;; *)
  echo "사용: tool/build_release.sh <staging|prod> <android|ios>" >&2
  exit 2
  ;;
esac
[[ -z "$(git status --porcelain)" ]] || { echo "commit하지 않은 변경이 있습니다." >&2; exit 1; }
if [[ "$env" == prod ]]; then require_promoted_commit; fi
commit="$(git rev-parse HEAD)"

export BUILD_MODE=release FIREBASE_ENV="$env" NODE_ENV=production
unset API_MODE API_BASE_URL STORYBOOK_ENABLED CRASHLYTICS_SELF_TEST
out="$PWD/.local/release"
mkdir -p "$out"

build_android() {
  local aab="$out/android.aab"
  rm -f "$aab"
  (cd android && ./gradlew :app:bundleRelease)
  cp android/app/build/outputs/bundle/release/app-release.aab "$aab"
  local signer
  signer="$(keytool -printcert -jarfile "$aab")"
  if [[ "$signer" == *"CN=Android Debug"* || "$signer" != *SHA256:* ]]; then
    echo "AAB가 업로드 키로 서명되지 않았습니다." >&2
    return 1
  fi
}

build_ios() {
  local archive="$out/ios.xcarchive" ipa_dir="$out/ios-ipa" app entitlements
  local key_path="${MYUNGLI_LOCAL_DIR:-$HOME/.config/myungli}/app/shared/appstore-connect-admin.p8"
  local auth=(-allowProvisioningUpdates -authenticationKeyPath "$key_path"
    -authenticationKeyID LKGA94F3KB -authenticationKeyIssuerID 0c874e33-b32a-426a-b5a5-a8da26e5e8bf)
  rm -rf "$archive" "$ipa_dir"
  xcodebuild archive -quiet -workspace ios/app.xcworkspace -scheme app -configuration Release \
    -destination 'generic/platform=iOS' -archivePath "$archive" "${auth[@]}"
  require_ios_purpose_strings "$archive/Products/Applications/app.app"
  tool/add_prebuilt_dsyms.sh "$archive"
  # 올릴 때와 같은 서명으로 IPA를 만들어 권한을 확인합니다.
  xcodebuild -exportArchive -archivePath "$archive" -exportPath "$ipa_dir" \
    -exportOptionsPlist tool/release/ExportOptions.plist "${auth[@]}"
  unzip -q "$ipa_dir"/*.ipa -d "$ipa_dir/unpacked"
  app="$ipa_dir/unpacked/Payload/app.app"
  entitlements="$ipa_dir/entitlements.plist"
  codesign -d --entitlements - --xml "$app" >"$entitlements" 2>/dev/null
  [[ "$(plutil -extract aps-environment raw "$entitlements")" == production ]]
  plutil -extract 'com\.apple\.developer\.applesignin' raw "$entitlements" >/dev/null
  [[ "$(plutil -extract UIDeviceFamily json -o - "$app/Info.plist")" == '[1]' ]]
}

npx expo prebuild --clean --platform "$platform"
"build_$platform"
[[ "$(git rev-parse HEAD)" == "$commit" && -z "$(git status --porcelain)" ]] || {
  echo "빌드하는 동안 코드나 커밋이 바뀌었습니다. 다시 만듭니다." >&2
  exit 1
}
tool/source-map.sh archive "$env" "$platform"
echo "만들었습니다: $env $platform, 커밋 ${commit:0:8}"
echo "올리기 전에 release 빌드를 기기에서 한 번 실행합니다(app/README.md 빌드 번호)."
