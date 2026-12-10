@Tags(['contract'])
library;

import 'dart:convert';
import 'dart:io';
import 'dart:ui';

import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/splash/splash_open_spec.dart';

/// 열림 애니메이션 정한 값이 design 계약(`logo/splash/splash-open.json`, V151)과 같은지,
/// 층 그림 asset이 그 6장인지 봅니다.
const _spec = '../docs/identity/design/logo/splash/splash-open.json';

Map<String, Object?> _read() =>
    jsonDecode(File(_spec).readAsStringSync()) as Map<String, Object?>;

Rect _rect(Object? value) {
  final v = (value! as List).cast<num>();
  return Rect.fromLTWH(
    v[0].toDouble(),
    v[1].toDouble(),
    v[2].toDouble(),
    v[3].toDouble(),
  );
}

void main() {
  group('열림 애니메이션 정한 값(V151)', () {
    test('자리 값이 splash-open.json과 같습니다', () {
      final splash = _read()['splash']! as Map<String, Object?>;
      expect(_rect(splash['layerRect']), SplashOpenSpec.layerRect);
      expect(_rect(splash['pagesRect']), SplashOpenSpec.pagesRect);
      expect(splash['hingeX'], SplashOpenSpec.hingeX);
      expect(splash['slideX'], SplashOpenSpec.slideX);
      // 원근 거리는 표지 판 폭 × 4입니다.
      final board = _rect(splash['boardRect']);
      expect(board.width * 4, closeTo(SplashOpenSpec.perspective, 0.01));
    });

    test('층 그림 asset이 계약의 6장을 화면에 쓰는 크기로 줄인 WebP입니다', () {
      final files = (_read()['files']! as Map).keys.cast<String>();
      expect(
        SplashOpenSpec.assets.map((a) => a.split('/').last).toSet(),
        files.map((f) => f.replaceAll('.png', '.webp')).toSet(),
      );
      for (final asset in SplashOpenSpec.assets) {
        final bytes = File(asset).readAsBytesSync();
        // RIFF....WEBP
        expect(ascii.decode(bytes.sublist(8, 12)), 'WEBP', reason: asset);
      }
    });
  });

  group('단계(V151 단계표)', () {
    test('시작은 네이티브와 같은 닫힌 책입니다', () {
      final frame = SplashOpenSpec.frameAt(Duration.zero);
      expect(frame.scale, 1);
      expect(frame.slideX, 0);
      expect(frame.shadeAlpha, 0);
      expect(frame.shadowLeftOpacity, 0);
      // 오른쪽에 놓인 동안 앞표지가 맨 위(그리는 순서 마지막)입니다.
      expect(frame.flips.map((f) => f.layer), [
        SplashFlipLayer.leafSecond,
        SplashFlipLayer.leafFirst,
        SplashFlipLayer.cover,
      ]);
    });

    test('420ms에 1.5배까지 커지고 그 뒤 표지가 넘어가기 시작합니다', () {
      expect(
        SplashOpenSpec.frameAt(const Duration(milliseconds: 210)).scale,
        inExclusiveRange(1, 1.5),
      );
      final grown = SplashOpenSpec.frameAt(const Duration(milliseconds: 420));
      expect(grown.scale, 1.5);
      expect(grown.flips.map((f) => f.angle), everyElement(0));
    });

    test('속지는 표지 시작 뒤 260, 380ms에 넘어가기 시작합니다', () {
      double angle(int ms, SplashFlipLayer layer) =>
          SplashOpenSpec.frameAt(Duration(milliseconds: ms)).flips
              .singleWhere((f) => f.layer == layer)
              .angle;
      expect(angle(680, SplashFlipLayer.leafFirst), 0);
      expect(angle(700, SplashFlipLayer.leafFirst), greaterThan(0));
      expect(angle(800, SplashFlipLayer.leafSecond), 0);
      expect(angle(820, SplashFlipLayer.leafSecond), greaterThan(0));
      expect(angle(1100, SplashFlipLayer.leafFirst), 180);
      expect(angle(1120, SplashFlipLayer.cover), 180);
    });

    test('넘어간 면은 나중에 넘어간 것이 위이고 뒷면을 그립니다', () {
      final opened = SplashOpenSpec.frameAt(SplashOpenSpec.openEnd);
      expect(opened.flips.map((f) => f.layer), [
        SplashFlipLayer.cover,
        SplashFlipLayer.leafFirst,
        SplashFlipLayer.leafSecond,
      ]);
      expect(opened.flips.every((f) => f.showsBack), isTrue);
      expect(opened.flips.map((f) => f.rotation), everyElement(0));
      expect(opened.slideX, SplashOpenSpec.slideX);
      expect(opened.shadowLeftOpacity, 1);
      expect(opened.shadeAlpha, closeTo(0, 1e-9));
    });

    test('넘어가는 면은 들릴수록 어둡고 오른쪽 면 그늘이 짙습니다', () {
      const flip = SplashFlip(SplashFlipLayer.cover, 90);
      expect(flip.brightness, closeTo(0.88, 1e-9));
      expect(flip.showsBack, isFalse);
      final mid = SplashOpenSpec.frameAt(const Duration(milliseconds: 770));
      expect(mid.shadeAlpha, inExclusiveRange(0, 0.22 + 1e-9));
      // 표지 각도 150° 전에는 왼쪽 면 그림자가 없습니다.
      expect(mid.shadowLeftOpacity, 0);
    });
  });
}
