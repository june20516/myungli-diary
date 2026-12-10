import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';

/// FCM 토큰이 바뀔 때 이 기기를 다시 등록하고, 로그아웃 때 이번 실행의 등록을 잊습니다
/// (#347 ②, D157 ③④, AQ4-A2).
///
/// 첫 등록은 진입 계산이 notify-ask 판정을 위해 합니다([ThisDevice.ensure]). 토큰은 기기의
/// 속성이라 바뀌어도 같은 기기이고, server는 같은 설치 id의 기기에 새 토큰을 둡니다. 로그아웃은
/// server `logout`이 그 세션의 기기를 끄므로 `deleteDevice`를 부르지 않습니다(기기 행을 지우면
/// 고른 알림 설정도 사라짐). 호출은 하나씩 차례로 돌고, 실패는 던지지 않고 예상 밖 오류만
/// 요약 보고합니다(D64).
final class DeviceRegistrar {
  /// [_ref]로 이 기기와 상태를 읽습니다.
  new(this._ref);

  final Ref _ref;
  Future<void> _queue = Future.value();

  /// 로그아웃을 시작한 뒤 진입이 `ready`를 벗어날 때까지 참입니다. 그사이 토큰 변경이
  /// 이전 계정으로 기기를 다시 등록하지 않게 합니다.
  bool _signingOut = false;

  /// 앞서 건 동기화가 모두 끝나면 완료됩니다.
  Future<void> get idle => _queue;

  /// 진입이 `ready`이고 이번 실행에서 이 기기를 등록했으면 지금의 권한과 토큰으로 다시
  /// 등록합니다(토큰 변경).
  Future<void> sync() => _enqueue(_sync);

  /// 로그아웃 전에 부릅니다. 이번 실행의 등록을 잊고, 진입이 `ready`를 벗어날 때까지
  /// 다시 등록하지 않습니다.
  Future<void> releaseForSignOut() async {
    _signingOut = true;
    _ref.read(thisDeviceProvider.notifier).forget();
  }

  /// 진입이 바뀔 때 provider가 부릅니다.
  void _onEntry(EntryState? previous, EntryState? next) {
    if (next != EntryState.ready) {
      _signingOut = false;
    }
  }

  Future<void> _sync() async {
    if (_signingOut || _ref.read(entryProvider) != EntryState.ready) return;
    if (_ref.read(thisDeviceProvider) == null) return;
    await _ref.read(thisDeviceProvider.notifier).register();
  }

  Future<void> _enqueue(Future<void> Function() step) {
    final next = _queue.then((_) => _guard(step));
    _queue = next;
    return next;
  }

  Future<void> _guard(Future<void> Function() step) async {
    try {
      await step();
    } on Object catch (error, stack) {
      recordUnlessAppError(_ref.read(crashReporterProvider), error, stack);
    }
  }
}

/// FCM 토큰이 바뀔 때 [DeviceRegistrar.sync]를 돌립니다. 앱 루트가 붙들어 둡니다
/// (`_onEntry`는 같은 라이브러리라 여기서 넘깁니다).
final deviceRegistrarProvider = Provider<DeviceRegistrar>((ref) {
  final registrar = DeviceRegistrar(ref);
  ref.listen<EntryState?>(
    entryProvider,
    registrar._onEntry,
    fireImmediately: true,
  );
  final subscription = ref
      .watch(pushMessagingProvider)
      .tokenRefreshes
      .listen((_) => unawaited(registrar.sync()));
  ref.onDispose(subscription.cancel);
  return registrar;
});
