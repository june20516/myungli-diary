#!/usr/bin/env bash
# 스토어 빌드의 네이티브 심볼을 Crashlytics에 올립니다(A105). 그 빌드 직후, 다시 빌드하기 전에 돌립니다.
#
#   tool/upload_crashlytics_symbols.sh <staging|prod> <android|ios>
#
# * android: Crashlytics Gradle 플러그인이 넣은 mapping file id와 R8 mapping을 함께 올립니다.
# * ios: archive의 dSYM을 Crashlytics SDK의 upload-symbols로 올립니다.
# JS의 source map은 Crashlytics에 올리지 않고 보관합니다(tool/source-map.sh).
set -euo pipefail
cd "$(dirname "$0")/.."

env="${1:-}" platform="${2:-}"
case "$env/$platform" in staging/android | staging/ios | prod/android | prod/ios) ;; *)
  echo "사용: tool/upload_crashlytics_symbols.sh <staging|prod> <android|ios>" >&2
  exit 2
  ;;
esac

if [[ "$platform" == android ]]; then
  [[ -f android/app/build/outputs/mapping/release/mapping.txt ]] ||
    { echo "R8 mapping이 없습니다. release 빌드 직후에 돌립니다." >&2; exit 1; }
  (cd android && BUILD_MODE=release FIREBASE_ENV="$env" NODE_ENV=production \
    ./gradlew :app:uploadCrashlyticsMappingFileRelease)
  exit
fi

app=.local/release/ios.xcarchive/Products/Applications/app.app
dsyms=.local/release/ios.xcarchive/dSYMs
[[ -d "$dsyms" ]] || { echo "dSYM이 없습니다: $dsyms" >&2; exit 1; }
uploader="$(find ios/build "$HOME/Library/Developer/Xcode/DerivedData" \
  -path '*firebase-ios-sdk/Crashlytics/upload-symbols' -type f 2>/dev/null | head -1)"
[[ -n "$uploader" ]] || { echo "upload-symbols를 찾지 못했습니다. iOS를 먼저 빌드합니다." >&2; exit 1; }
"$uploader" -gsp "$app/GoogleService-Info.plist" -p ios "$dsyms"
