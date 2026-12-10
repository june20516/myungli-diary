import 'package:flutter/widgets.dart';

/// 정적 네이티브 스플래시(iOS LaunchScreen, Android SplashScreen API)가 화면에서 걷히기를
/// 기다리는 경계(D157 ⑦, #1699).
///
/// 두 플랫폼 모두 Flutter의 첫 프레임이 실제로 그려진 뒤에 네이티브 스플래시를 걷습니다.
/// 그 전에 시작한 움직임은 사용자가 보기 전에 진행돼 버리므로, launch의 열림 애니메이션은
/// 이 경계가 끝난 뒤 시계를 시작합니다.
abstract interface class NativeSplash {
  /// 네이티브 스플래시가 걷히면 끝납니다.
  Future<void> untilGone();
}

/// 엔진의 첫 프레임 래스터 완료와 걷기 페이드를 기다립니다(기본값).
///
/// 첫 프레임 완료는 [WidgetsBinding.waitUntilFirstFrameRasterized]입니다. 엔진은 첫 프레임의
/// 타이밍만큼은 묶지 않고 래스터 직후 바로 보고합니다(`shell.cc` `OnFrameRasterized`). iOS는
/// 그 뒤 LaunchScreen을 [fade] 동안 흐리게 걷습니다(Flutter `SplashScreenManager`
/// `defaultAnimationDuration`). 걷히는 동안 움직이면 두 책이 겹쳐 보이므로 그만큼 더 기다립니다.
final class EngineNativeSplash implements NativeSplash {
  /// 경계를 만듭니다.
  const new();

  /// 네이티브 스플래시가 흐려지며 걷히는 시간.
  static const Duration fade = Duration(milliseconds: 200);

  @override
  Future<void> untilGone() async {
    await WidgetsBinding.instance.waitUntilFirstFrameRasterized;
    await Future<void>.delayed(fade);
  }
}

/// 네이티브 스플래시가 없는 것으로 보고 바로 끝냅니다(위젯 테스트: 엔진이 없어 첫 프레임
/// 래스터 완료가 오지 않음).
final class NoNativeSplash implements NativeSplash {
  /// 경계를 만듭니다.
  const new();

  @override
  Future<void> untilGone() async {}
}
