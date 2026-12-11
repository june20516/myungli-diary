import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/token_store.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/storage/app_database.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';

/// 로그아웃([AuthEvent.signedOut]) 뒤 이전 계정의 로컬 흔적을 정리합니다.
///
/// 어떤 경로의 로그아웃이든(refresh 거부, `getMe` 401, 계정 삭제, 자발적 로그아웃)
/// `TokenStore.signOut`의 이벤트로 돕니다. 기기에는 한 번에 한 계정만 로그인하므로 계정
/// id를 기억하지 않고 모든 계정의 캐시·일기 초안과 온보딩 입력을 지웁니다
/// ([AppDatabase.clearSignedOutData]). 캐시·초안 지우기는 계정 합치기 뒤 정리
/// ([AppDatabase.clearAccountData])와 같은 함수입니다. 기기 플래그(설치 id 포함)는 남기고,
/// 이번 실행의 기기 등록([ThisDevice])을 잊고 저장된 기기 id([registeredDeviceIdKey])를
/// 지우고, FCM 토큰을 버립니다. 이 기기의 알림 설정은 server 기기에 남아 같은 계정이 다시
/// 로그인하면 이어집니다(D157 ③, AQ4-A2). 그래서 이번 실행에서 내 정보를 받기 전에 로그아웃돼도
/// 정리됩니다. 외부 SDK 연결 해제는 `AccountLinker`가 맡습니다.
final class SignOutCleaner {
  /// [_ref]로 DB와 보고 담당을 읽는 정리 담당을 만듭니다.
  new(this._ref);

  final Ref _ref;

  /// 정리를 하고 끝나면 돌아옵니다. 한 단계가 실패해도 나머지는 계속하고 요약만 보고합니다.
  Future<void> clean() async {
    await _guard(() => _ref.read(appDatabaseProvider).clearSignedOutData());
    // 다음 계정은 진입 계산에서 같은 설치 id로 다시 등록합니다. server는 로그아웃, 세션 만료,
    // 강제 로그아웃 때 그 세션의 기기를 끄므로 앱은 `deleteDevice`를 부르지 않습니다(D157 ④).
    _ref.read(thisDeviceProvider.notifier).forget();
    await _guard(
      () => _ref.read(deviceFlagsStoreProvider).remove(registeredDeviceIdKey),
    );
    // 해제 요청을 못 보낸 경로에서도 이전 계정 알림이 이 기기로 오지 않게 FCM 토큰을
    // 버립니다. 다음 로그인은 새 토큰으로 등록합니다(#1254 app-Q1-4).
    await _guard(() => _ref.read(pushMessagingProvider).deleteToken());
  }

  Future<void> _guard(Future<void> Function() step) async {
    try {
      await step();
    } on Object catch (error, stack) {
      _ref.read(crashReporterProvider).record(CrashSummary.from(error), stack);
    }
  }
}

/// 로그아웃 이벤트를 들으며 [SignOutCleaner]를 돌립니다. 앱 루트가 붙들어 둡니다.
final signOutCleanerProvider = Provider<SignOutCleaner>((ref) {
  final cleaner = SignOutCleaner(ref);
  final subscription = ref
      .watch(tokenStoreProvider)
      .events
      .where((event) => event == AuthEvent.signedOut)
      .listen((_) => unawaited(cleaner.clean()));
  ref.onDispose(subscription.cancel);
  return cleaner;
});
