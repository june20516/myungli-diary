import 'dart:math' as math;

import 'package:flutter/animation.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';

/// 스플래시 열림 애니메이션의 정한 값(design 결정 V151, D157 ⑦ 개정, Ledger AQ4-DS4).
///
/// 자리 값의 출처는 `docs/identity/design/logo/splash/splash-open.json`이고 단위는 스플래시
/// 288 캔버스(화면 전체 가운데, 왼쪽 위가 0, 0)입니다. 단계 시간과 곡선은
/// `visual-identity.md` "열림 애니메이션" 표입니다. 값이 계약과 같은지는
/// `test/app/splash_open_spec_test.dart`가 봅니다.
abstract final class SplashOpenSpec {
  /// 스플래시 캔버스 한 변(dp, pt). 네이티브 스플래시 표지와 같습니다(V150).
  static const double canvas = 288;

  /// 층 그림 6장을 모두 겹쳐 그리는 사각형.
  static const Rect layerRect = Rect.fromLTWH(-33.04, 55.85, 265.44, 176.96);

  /// 앞표지와 속지 두 장이 넘어가는 세로 축(캔버스 x).
  static const double hingeX = 99.07;

  /// 펼친 책 가운데를 캔버스 가운데로 옮기는 거리(오른쪽).
  static const double slideX = 41.56;

  /// 오른쪽 속지 면. 넘어가는 동안 그늘이 스칩니다.
  static const Rect pagesRect = Rect.fromLTWH(99.59, 81.43, 93.4, 123.21);

  /// 원근 거리(표지 판 폭 × 4).
  static const double perspective = 368.76;

  /// 커짐 끝 배율. 기준점은 캔버스 가운데입니다.
  static const double growScale = 1.5;

  /// 커짐.
  static const Duration growDuration = Motion.long;

  /// 커짐 곡선.
  static const Curve growCurve = Motion.enter;

  /// 표지 넘김 시작(커짐이 끝날 때).
  static const Duration coverStart = growDuration;

  /// 표지 넘김.
  static const Duration coverDuration = Motion.open;

  /// 속지 한 장 넘김.
  static const Duration leafDuration = Motion.long;

  /// 넘김 곡선(표지, 속지).
  static const Curve flipCurve = Motion.standard;

  /// 넘어가는 면이 가장 어두워질 때 줄이는 밝기.
  static const double flipDarken = 0.12;

  /// 오른쪽 속지 면 그늘 색(투명도는 [frameAt]이 정함).
  static const Color shadeColor = Color.fromARGB(255, 40, 32, 24);

  /// 그늘이 가장 짙을 때의 투명도.
  static const double shadeMaxAlpha = 0.22;

  /// 그늘이 옅어져 사라지는 자리(속지 면 폭의 비율).
  static const double shadeExtent = 0.7;

  /// 펼친 왼쪽 면 그림자가 나타나기 시작하는 표지 각도.
  static const double shadowLeftFromAngle = 150;

  /// 다음 화면이 스며들 수 있는 때(펼친 끝 모습).
  static const Duration openEnd = Duration(milliseconds: 1220);

  /// 층 그림 asset 폴더(`tool/gen_app_icons.dart`가 만듦).
  static const String assetDir = 'assets/brand/myungli/splash_open';

  /// 펼친 왼쪽 면 그림자.
  static const String shadowLeft = '$assetDir/shadow-left.webp';

  /// 뒤표지, 책등, 속지 윗면, 단면, 책갈피 끈, 원래 그림자.
  static const String bookBase = '$assetDir/book-base.webp';

  /// 층 그림 asset 전부. 첫 프레임 전에 미리 읽습니다.
  static const List<String> assets = [
    shadowLeft,
    bookBase,
    '$assetDir/leaf-front.webp',
    '$assetDir/leaf-back.webp',
    '$assetDir/cover-front.webp',
    '$assetDir/cover-inside.webp',
  ];

  /// [elapsed](launch 첫 프레임부터) 때의 모습.
  static SplashOpenFrame frameAt(Duration elapsed) {
    final grow = growCurve.transform(
      _progress(elapsed, Duration.zero, growDuration),
    );
    final flips = [
      for (final layer in SplashFlipLayer.values)
        SplashFlip(
          layer,
          180 *
              flipCurve.transform(
                _progress(elapsed, layer.start, layer.duration),
              ),
        ),
    ];
    final coverAngle = flips.first.angle;
    final shade = flips.map((flip) => flip.lift).reduce(math.max);
    return SplashOpenFrame(
      scale: 1 + (growScale - 1) * grow,
      slideX: slideX * coverAngle / 180,
      shadeAlpha: shadeMaxAlpha * shade,
      shadowLeftOpacity:
          ((coverAngle - shadowLeftFromAngle) / (180 - shadowLeftFromAngle))
              .clamp(0, 1),
      flips: _paintOrder(flips),
    );
  }

  /// 오른쪽에 놓인 동안(90° 이하)은 앞표지가 맨 위, 넘어간 면은 나중에 넘어간 것이 위입니다.
  static List<SplashFlip> _paintOrder(List<SplashFlip> flips) {
    int depth(SplashFlip flip) =>
        flip.showsBack ? 10 + flip.layer.index : 10 - flip.layer.index;
    return [...flips]..sort((a, b) => depth(a).compareTo(depth(b)));
  }

  static double _progress(Duration elapsed, Duration start, Duration length) =>
      ((elapsed - start).inMicroseconds / length.inMicroseconds).clamp(0, 1);
}

/// 넘어가는 면 셋. 순서는 오른쪽에 놓였을 때 위에서부터입니다.
enum SplashFlipLayer {
  /// 앞표지(바깥에 낙관, 안쪽은 조금 어두운 초록 천).
  cover(
    'cover-front.webp',
    'cover-inside.webp',
    SplashOpenSpec.coverStart,
    SplashOpenSpec.coverDuration,
  ),

  /// 속지 첫째. 표지 시작 뒤 260ms에 넘어가기 시작합니다.
  leafFirst(
    'leaf-front.webp',
    'leaf-back.webp',
    Duration(milliseconds: 680),
    SplashOpenSpec.leafDuration,
  ),

  /// 속지 둘째. 표지 시작 뒤 380ms에 넘어가기 시작합니다.
  leafSecond(
    'leaf-front.webp',
    'leaf-back.webp',
    Duration(milliseconds: 800),
    SplashOpenSpec.leafDuration,
  );

  new(this._front, this._back, this.start, this.duration);

  final String _front;
  final String _back;

  /// launch 첫 프레임부터 넘김이 시작하는 때.
  final Duration start;

  /// 넘김 시간.
  final Duration duration;

  /// 오른쪽에 놓였을 때 보이는 면.
  String get front => '${SplashOpenSpec.assetDir}/$_front';

  /// 넘어간 뒤 보이는 면.
  String get back => '${SplashOpenSpec.assetDir}/$_back';
}

/// 넘어가는 면 하나의 각도.
final class SplashFlip {
  /// [angle]은 0°(오른쪽에 놓임)에서 180°(왼쪽으로 넘어감)입니다.
  const new(this.layer, this.angle);

  /// 어느 면인지.
  final SplashFlipLayer layer;

  /// 넘어간 각도(°).
  final double angle;

  /// 90°를 넘으면 앞면 대신 뒷면을 그립니다.
  bool get showsBack => angle > 90;

  /// 들린 정도(sin 각도). 밝기와 그늘이 따릅니다.
  double get lift => math.sin(angle * math.pi / 180);

  /// 그릴 밝기 배율.
  double get brightness => 1 - SplashOpenSpec.flipDarken * lift;

  /// 축을 기준으로 돌리는 각(라디안). 앞면은 오른쪽 끝이 화면 앞으로 들리며 왼쪽으로
  /// 넘어가고, 뒷면은 넘어간 끝 자리(180°)에서 그대로 보이도록 반 바퀴 돌려 둔 그림입니다.
  double get rotation => (showsBack ? 180 - angle : -angle) * math.pi / 180;
}

/// 한 때의 열림 모습.
final class SplashOpenFrame {
  /// 모습을 만듭니다.
  const new({
    required this.scale,
    required this.slideX,
    required this.shadeAlpha,
    required this.shadowLeftOpacity,
    required this.flips,
  });

  /// 책 전체 배율(캔버스 가운데 기준).
  final double scale;

  /// 책 전체를 오른쪽으로 옮긴 거리.
  final double slideX;

  /// 오른쪽 속지 면 그늘 투명도.
  final double shadeAlpha;

  /// 펼친 왼쪽 면 그림자 투명도.
  final double shadowLeftOpacity;

  /// 넘어가는 면. 그리는 순서(아래부터)입니다.
  final List<SplashFlip> flips;
}
