import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';

/// 네이티브 스플래시 자원이 design 결정 V150과 Dart 토큰(`bg.base`)과 맞는지 봅니다.
/// 색은 손으로 적은 네이티브 파일이라 토큰이 바뀌면 여기서 어긋남이 드러납니다.
const _res = 'android/app/src/main/res';
const _assets = 'ios/Runner/Assets.xcassets';

String _hex(Color color) {
  final rgb = color.toARGB32() & 0xFFFFFF;
  return '#${rgb.toRadixString(16).padLeft(6, '0').toUpperCase()}';
}

String _androidColor(String values) {
  final xml = File('$_res/$values/colors.xml').readAsStringSync();
  return RegExp('<color name="splash_background">(#[0-9A-Fa-f]{6})</color>')
      .firstMatch(xml)![1]!
      .toUpperCase();
}

String _iosColor(Map<String, Object?> entry) {
  final components = ((entry['color']! as Map)['components']! as Map)
      .cast<String, String>();
  String byte(String key) => int.parse(
    components[key]!.substring(2),
    radix: 16,
  ).toRadixString(16).padLeft(2, '0').toUpperCase();
  return '#${byte('red')}${byte('green')}${byte('blue')}';
}

void main() {
  test('Android 스플래시 바탕은 bg.base 라이트와 다크입니다', () {
    expect(_androidColor('values'), _hex(lightColors.bgBase));
    expect(_androidColor('values-night'), _hex(darkColors.bgBase));
  });

  test('Android 테마는 SplashScreen, 아이콘 배경 없이 표지와 바탕입니다', () {
    for (final values in ['values', 'values-night']) {
      final styles = File('$_res/$values/styles.xml').readAsStringSync();
      expect(styles, contains('parent="Theme.SplashScreen"'));
      expect(
        styles,
        contains('name="windowSplashScreenAnimatedIcon">@drawable/splash_mark'),
      );
      expect(
        styles,
        contains(
          'name="windowSplashScreenBackground">@color/splash_background',
        ),
      );
      expect(styles, isNot(contains('windowSplashScreenIconBackgroundColor')));
      expect(styles, isNot(contains('windowSplashScreenBrandingImage')));
      expect(
        styles,
        contains('name="android:windowBackground">@color/splash_background'),
      );
    }
  });

  test('Android 표지는 밀도마다 288dp입니다', () {
    const densities = {
      'mdpi': 288,
      'hdpi': 432,
      'xhdpi': 576,
      'xxhdpi': 864,
      'xxxhdpi': 1152,
    };
    for (final MapEntry(key: density, value: px) in densities.entries) {
      final file = File('$_res/drawable-$density/splash_mark.png');
      expect(_pngSize(file), (px, px), reason: density);
    }
  });

  test('iOS 스플래시 바탕 색 애셋은 bg.base 라이트와 다크입니다', () {
    final json = jsonDecode(
      File('$_assets/SplashBackground.colorset/Contents.json')
          .readAsStringSync(),
    ) as Map<String, Object?>;
    final colors = (json['colors']! as List).cast<Map<String, Object?>>();
    final light = colors.singleWhere((c) => c['appearances'] == null);
    final dark = colors.singleWhere((c) => c['appearances'] != null);
    expect(_iosColor(light), _hex(lightColors.bgBase));
    expect(_iosColor(dark), _hex(darkColors.bgBase));
  });

  test('iOS 표지는 288pt @1x~@3x이고 LaunchScreen이 바탕과 표지를 씁니다', () {
    for (final (suffix, px) in [('', 288), ('@2x', 576), ('@3x', 864)]) {
      final file = File('$_assets/SplashMark.imageset/SplashMark$suffix.png');
      expect(_pngSize(file), (px, px), reason: suffix);
    }
    final storyboard = File('ios/Runner/Base.lproj/LaunchScreen.storyboard')
        .readAsStringSync();
    expect(storyboard, contains('image="SplashMark"'));
    expect(
      storyboard,
      contains('<color key="backgroundColor" name="SplashBackground"/>'),
    );
    expect(storyboard, contains('constant="288"'));
    // 안전 영역이 아니라 상위 뷰 가운데입니다.
    expect(storyboard, isNot(contains('safeArea')));
  });

  test('Flutter launch 표지는 288 논리 px의 1x~3x입니다', () {
    for (final (dir, px) in [('', 288), ('2.0x/', 576), ('3.0x/', 864)]) {
      final file = File('assets/brand/myungli/${dir}splash_mark.png');
      expect(_pngSize(file), (px, px), reason: dir);
    }
  });
}

/// PNG 머리(IHDR)의 가로, 세로.
(int, int) _pngSize(File file) {
  final bytes = file.readAsBytesSync();
  final data = ByteData.sublistView(bytes);
  return (data.getUint32(16), data.getUint32(20));
}
