#!/usr/bin/env bash
# React Native가 미리 빌드해 배포하는 framework의 dSYM을 받아 iOS archive에 넣습니다(#1866).
#
#   tool/add_prebuilt_dsyms.sh <archive>
#
# 우리가 컴파일하지 않는 셋(React, ReactNativeDependencies, hermesvm)은 archive에 dSYM이 생기지 않습니다.
# 설치된 버전의 것을 공식 배포처(Maven)에서 받고, 앱에 든 framework와 UUID가 다르면 멈춥니다.
# 압축본이 모두 600MB쯤이라 기기용 dSYM만 .local/prebuilt-dsyms/에 두고, 버전이 바뀔 때만 다시 받습니다.
# 필요: curl, jq, shasum, tar, dwarfdump(Xcode).
set -euo pipefail
cd "$(dirname "$0")/.."

[[ $# -eq 1 ]] || { echo "사용: tool/add_prebuilt_dsyms.sh <archive>" >&2; exit 2; }
archive="$1"
frameworks="$archive/Products/Applications/app.app/Frameworks"
[[ -d "$frameworks" ]] || { echo "archive에 framework가 없습니다: $archive" >&2; exit 2; }

cache=.local/prebuilt-dsyms
maven=https://repo1.maven.org/maven2/com/facebook
react_native="$(jq -r .version node_modules/react-native/package.json)"
hermes="$(jq -r .version node_modules/hermes-compiler/package.json)"
work_dir="$(mktemp -d)"
trap 'rm -rf "$work_dir"' EXIT

uuid_of() { dwarfdump --uuid "$1" | awk '/\(arm64\)/ { print $2 }'; }

# 배포본에서 기기용 dSYM 하나만 꺼내 보관합니다.
#   download <주소> <배포본 안의 경로> <보관할 자리>
download() {
  local url="$1" path="$2" cached="$3" tarball="$work_dir/dsym.tar.gz" expected
  echo "받는 중: ${url##*/}"
  curl -sSfL -o "$tarball" "$url"
  expected="$(curl -sSfL "$url.sha1")"
  [[ "$(shasum "$tarball" | cut -d' ' -f1)" == "${expected%% *}" ]] ||
    { echo "checksum이 다릅니다: $url" >&2; return 1; }
  rm -rf "$work_dir/unpacked"
  mkdir -p "$work_dir/unpacked" "$(dirname "$cached")"
  tar -xzf "$tarball" -C "$work_dir/unpacked"
  mv "$work_dir/unpacked/$path" "$cached"
}

#   add <framework> <버전> <배포본 안의 폴더> <주소>
add() {
  local name="$1" version="$2" folder="$3" url="$4"
  local dsym="$name.framework.dSYM"
  local cached="$cache/$version/$dsym"
  [[ -d "$cached" ]] || download "$url" "$folder/$dsym" "$cached"
  local built symbols
  built="$(uuid_of "$frameworks/$name.framework/$name")"
  symbols="$(uuid_of "$cached")"
  [[ -n "$built" && "$built" == "$symbols" ]] ||
    { echo "${name}의 dSYM이 앱에 든 것과 다릅니다(앱 ${built:-없음}, dSYM ${symbols:-없음})." >&2; return 1; }
  rm -rf "${archive:?}/dSYMs/$dsym"
  mkdir -p "$archive/dSYMs"
  cp -R "$cached" "$archive/dSYMs/$dsym"
  echo "넣었습니다: $dsym"
}

core="$maven/react/react-native-artifacts/$react_native/react-native-artifacts-$react_native-reactnative"
add React "$react_native" ios-arm64 "$core-core-dSYM-release.tar.gz"
add ReactNativeDependencies "$react_native" ios-arm64 "$core-dependencies-dSYM-release.tar.gz"
add hermesvm "$hermes" iphoneos \
  "$maven/hermes/hermes-ios/$hermes/hermes-ios-$hermes-hermes-framework-dSYM-release.tar.gz"
