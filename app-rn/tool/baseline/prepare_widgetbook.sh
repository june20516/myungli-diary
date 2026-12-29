#!/usr/bin/env bash
# Widgetbook 기준 그림을 찍을 수집용 앱을 준비합니다(계획 3-0-1).
# app/은 동결이라 고치지 않고, app-rn/.local/widgetbook-capture에 사본을 만들어 수집용 진입점을 넣습니다.
# 결과: 사본 폴더와 수집 목록 capture-list.tsv. 이어서 그 폴더에서 `flutter build … -t lib/main_capture.dart`로 빌드합니다.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
app_rn="$(cd "$here/../.." && pwd)"
app="$(cd "$app_rn/../app" && pwd)"
out="$app_rn/.local/widgetbook-capture"

mkdir -p "$out"
rsync -a --delete --exclude .dart_tool --exclude build --exclude capture-list.tsv "$app/widgetbook/" "$out/"
# 네이티브 설정(AdMob id, URL scheme 등)은 앱의 것을 그대로 씁니다.
for dir in android ios config; do
  rsync -a --exclude .gradle --exclude Pods --exclude .symlinks --exclude ephemeral "$app/$dir" "$out/"
done

# 앱과 함께 설치할 수 있게 id만 바꿉니다.
perl -pi -e 's/applicationId = "app\.myungli\.diary"/applicationId = "app.myungli.capture"/' "$out/android/app/build.gradle.kts"
perl -pi -e 's/PRODUCT_BUNDLE_IDENTIFIER = app\.myungli\.diary;/PRODUCT_BUNDLE_IDENTIFIER = app.myungli.capture;/' "$out/ios/Runner.xcodeproj/project.pbxproj"
grep -q 'app.myungli.capture' "$out/android/app/build.gradle.kts"
grep -q 'app.myungli.capture' "$out/ios/Runner.xcodeproj/project.pbxproj"

# 앱의 상대 경로를 사본 위치에 맞춥니다. 글꼴은 사본 안에 둡니다. 사본 밖을 가리키면 빌드한 앱에서 찾지 못해
# 시스템 글꼴로 그려집니다.
rsync -a --delete "$app/assets/fonts/" "$out/assets/fonts/"
perl -pi -e 's{path: \.\.$}{path: ../../../app}; s{\.\./assets/}{assets/}' "$out/pubspec.yaml"

# 실제 앱의 화면은 Material에서 기본 글자 스타일(줄 높이, 남는 높이를 위아래로 나누는 방법)을 물려받는데
# Widgetbook의 무대에는 그것이 비어 있어 글자가 1~2dp 다르게 놓입니다. 실제 앱처럼 Material 위에 올립니다.
perl -pi -e 's{child: Align\(alignment: Alignment\.topLeft, child: child\)}{child: Align(alignment: Alignment.topLeft, child: Material(type: MaterialType.transparency, child: child))}' "$out/lib/stage.dart"
grep -q 'MaterialType.transparency' "$out/lib/stage.dart"

cp "$here/widgetbook_capture_main.dart" "$out/lib/main_capture.dart"
cp "$here/widgetbook_capture_catalog.dart" "$out/lib/capture_catalog.dart"
cp "$here/widgetbook_capture_list_test.dart" "$out/test/capture_list_test.dart"
cp "$here/widgetbook_capture_open_test.dart" "$out/test/capture_open_test.dart"

cd "$out"
flutter pub get
CAPTURE_LIST="$out/capture-list.tsv" flutter test test/capture_list_test.dart test/capture_open_test.dart
wc -l < "$out/capture-list.tsv"
