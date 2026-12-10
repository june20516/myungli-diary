import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/pending_revocations.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/api/gen/model/me.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/token_store.dart';
import 'package:myungli_diary/core/platform/ad_consent.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/storage/cache_store.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:pub_semver/pub_semver.dart';

/// 설치된 앱 버전.
final appVersionProvider = FutureProvider<Version>((ref) async {
  final info = await PackageInfo.fromPlatform();
  return parseAppVersion(info.version);
}, retry: (_, _) => null);

/// 실행 중인 플랫폼. 최소 버전 선택에 쓰며 테스트가 바꿉니다.
final targetPlatformProvider = Provider<TargetPlatform>(
  (ref) => defaultTargetPlatform,
);

/// 진입 계산이 로그아웃 해제 대기의 폐기를 기다리는 한계.
const pendingRevokeTimeLimit = Duration(seconds: 3);

/// 진입 갈래를 계산합니다.
///
/// 설치 확인 → `getAppConfig` → 토큰 확인 → `getMe` 순서입니다. 설치 표시
/// ([installedKey])가 없으면 다시 설치한 것이라 이전 설치의 토큰을 버립니다. 통신이 실패하면 오류 상태가
/// 되고(launch 화면이 다시 시도를 보임), `getMe`가 401이면 남은 토큰을 지우고
/// (`TokenStore.signOut`) 로그아웃으로 봅니다. `signedOut` 이벤트가 나가
/// 로컬 정리가 돕니다. 토큰 이벤트(로그아웃, 약관 동의 필요)를 받으면 다시 계산합니다.
///
/// 이 계산이 내는 [meProvider]가 세션 복원과 로그인 뒤 계정 연결의 유일한 출처입니다
/// (`AccountLinker`).
class EntryController extends AsyncNotifier<EntrySnapshot> {
  @override
  Future<EntrySnapshot> build() {
    final tokens = ref.watch(tokenStoreProvider);
    final subscription = tokens.events.listen((event) {
      if (event == AuthEvent.signedOut) {
        // 다시 계산이 실패해도 이전 계정의 갈래(ready 등)가 남지 않게 먼저 로그아웃으로 둡니다.
        // 앱 설정(법적 문서 주소)은 계정과 상관없으므로 이전 값을 그대로 둡니다.
        state = AsyncData(
          EntrySnapshot(
            EntryState.signedOut,
            null,
            config: state.value?.config,
          ),
        );
      }
      ref.invalidateSelf();
    });
    ref.onDispose(subscription.cancel);
    return _compute();
  }

  /// 다시 계산하고 끝나면 돌아옵니다. 로그인·온보딩·약관 동의가 끝나면 부릅니다.
  ///
  /// 계산이 실패하면 그 오류를, 아니면 null을 돌려줍니다. 실패해도 state(AsyncError)에
  /// 이전 값이 남아 갈래는 그대로이므로, 부른 화면이 이 오류를 안내하고 다시 시도를 받습니다.
  ///
  /// build를 다시 돌리므로 겹친 계산은 Riverpod이 오래된 결과를 버립니다.
  /// 계산 중에도 이전 값이 남아 라우터는 launch로 되돌아가지 않습니다.
  Future<AppError?> refresh() async {
    if (!ref.mounted) {
      return null;
    }
    ref.invalidateSelf();
    try {
      await future;
      return null;
    } on AppError catch (error) {
      return error;
    } on Object catch (error) {
      return UnexpectedError(error);
    }
  }

  /// 내 정보(`getMe`)만 다시 받아 state의 `me`를 바꿉니다. 갈래·앱 설정은 그대로입니다.
  ///
  /// 구매·동기화 뒤 광고 제거 상태를 갱신하려고 씁니다. 다시 계산하지 않으므로 라우터가
  /// launch로 되돌아가지 않습니다. 로그아웃 판단은 `me` 유무로 합니다.
  ///
  /// 로그아웃 상태이거나 진입을 다시 계산하는 중이면 아무것도 하지 않습니다. 기다리는 사이
  /// state가 바뀌었거나(새 계산·로그아웃) 다시 계산이 시작됐으면 결과를 버립니다.
  /// 통신 실패는 삼키고 이전 `me`를 둡니다.
  Future<void> reloadMe() async {
    final current = state.value;
    if (!ref.mounted ||
        state.isLoading ||
        current == null ||
        current.me == null) {
      return;
    }
    final Me me;
    try {
      me = await _call(ref.read(restClientProvider).getMe);
    } on Object catch (error, stack) {
      if (ref.mounted) {
        recordUnlessAppError(ref.read(crashReporterProvider), error, stack);
      }
      return;
    }
    if (!ref.mounted || state.isLoading || !identical(state.value, current)) {
      return;
    }
    state = AsyncData(EntrySnapshot(current.entry, me, config: current.config));
  }

  /// 받은 내 정보 [me]로 state의 `me`를 바꾸고 갈래를 다시 계산합니다. `getMe`를 부르지 않습니다.
  ///
  /// 계정 합치기처럼 응답이 곧 새 내 정보일 때 씁니다(`mergeAccounts`). 앱 설정은 지금 값을
  /// 다시 쓰고, 없을 때만(대역·테스트) 받습니다. 토큰은 읽기만 합니다.
  ///
  /// 실패하면 그 오류를, 아니면 null을 돌려줍니다. 실패하면 state는 그대로입니다.
  Future<AppError?> applyMe(Me me) async {
    if (!ref.mounted) {
      return null;
    }
    try {
      final snapshot = await _compute(
        knownMe: me,
        knownConfig: state.value?.config,
      );
      if (ref.mounted) {
        state = AsyncData(snapshot);
      }
      return null;
    } on AppError catch (error) {
      return error;
    } on Object catch (error) {
      return UnexpectedError(error);
    }
  }

  /// 진입 갈래를 계산합니다. [knownMe]·[knownConfig]가 있으면 그 요청(`getMe`·
  /// `getAppConfig`)을 부르지 않고 그 값을 씁니다.
  Future<EntrySnapshot> _compute({Me? knownMe, AppConfig? knownConfig}) async {
    final api = ref.read(restClientProvider);
    final tokens = ref.read(tokenStoreProvider);
    final flags = ref.read(deviceFlagsStoreProvider);
    final appVersion = await ref.read(appVersionProvider.future);

    if (!await flags.readBool(installedKey)) {
      // 다시 설치: 이전 설치의 Keychain 토큰은 버립니다. DB가 비어 있어 정리할
      // 로컬 데이터가 없으므로 로그아웃 이벤트는 내지 않습니다.
      await tokens.discardWithoutEvent();
      await flags.writeBool(installedKey, value: true);
    }

    // 오프라인 로그아웃 때 폐기하지 못한 세션을 먼저 폐기합니다(D157 ④). 실행을 길게 막지
    // 않도록 한계가 지나면 기다리지 않고, 폐기는 뒤에서 이어집니다.
    await ref
        .read(pendingRevocationsProvider)
        .revokeAll()
        .timeout(pendingRevokeTimeLimit, onTimeout: () {});

    final config = knownConfig ?? await _call<AppConfig>(api.getAppConfig);
    final minimum = parseAppVersion(
      minimumVersionFor(config, ref.read(targetPlatformProvider)),
    );

    final hasSession = await tokens.hasSession();
    Me? me;
    if (hasSession && appVersion >= minimum && knownMe != null) {
      me = knownMe;
    } else if (hasSession && appVersion >= minimum) {
      try {
        me = await _call(api.getMe);
      } on AppError catch (e) {
        if (!_isUnauthorized(e)) {
          rethrow;
        }
        // refresh 거부로 interceptor가 이미 로그아웃했다면 이벤트를 두 번 내지 않습니다.
        if (await tokens.hasSession()) {
          await tokens.signOut();
        }
        return EntrySnapshot(EntryState.signedOut, null, config: config);
      }
    }

    final deviceNotificationUndecided = await _deviceNotificationUndecided(me);
    EntryState compute({required bool adConsentDone}) => computeEntry(
      appVersion: appVersion,
      minimumVersion: minimum,
      hasSession: hasSession,
      me: me,
      adConsentDone: adConsentDone,
      deviceNotificationUndecided: deviceNotificationUndecided,
    );

    final entry = compute(
      adConsentDone: ref.read(adConsentSessionProvider) != null,
    );
    if (entry != EntryState.adConsentRequired) {
      // 이 기기 알림 미정(notifyAskRequired)이면 광고 동의는 notify-ask 뒤로 미룹니다. 그 화면의
      // OS 알림 권한 창과 ATT 창이 겹치면 ATT가 뜨지 않습니다(AQ4-A1).
      return EntrySnapshot(entry, me, config: config);
    }
    // 결과(맞춤, 비맞춤)와 상관없이 이번 실행에서 거친 것으로 칩니다(D157 ①).
    await ref.read(adConsentSessionProvider.notifier).gather();
    return EntrySnapshot(compute(adConsentDone: true), me, config: config);
  }

  /// 프로필까지 갖춘 회원이면 이 기기를 등록하고(이번 실행에 이미 했으면 그 결과) 알림이
  /// 미정인지 봅니다(D157 ②③). 등록이 실패하면(오프라인 등) 막지 않고 미정이 아닌 것으로
  /// 봐 이번 실행은 notify-ask 없이 갑니다. 다음 실행에서 다시 봅니다.
  Future<bool> _deviceNotificationUndecided(Me? me) async {
    if (me == null || me.consentRequired || !me.hasProfile) return false;
    try {
      final device = await ref.read(thisDeviceProvider.notifier).ensure();
      return device.notification.status ==
          NotificationSettingStatusEnum.notAsked;
    } on Object catch (error, stack) {
      recordUnlessAppError(ref.read(crashReporterProvider), error, stack);
      return false;
    }
  }

  bool _isUnauthorized(AppError error) => switch (error) {
    ProblemError(:final status) => status == 401,
    UnexpectedError(:final cause) =>
      cause is DioException && cause.response?.statusCode == 401,
    _ => false,
  };

  Future<T> _call<T>(Future<Response<T>> Function() request) async {
    try {
      final response = await request();
      final data = response.data;
      if (data == null) {
        throw UnexpectedError(StateError('빈 응답'));
      }
      return data;
    } on DioException catch (e) {
      // 원래 요청 위치의 stack을 남겨 crash 기록이 실패 지점을 가리키게 합니다.
      Error.throwWithStackTrace(appErrorFrom(e), e.stackTrace);
    }
  }
}

/// 진입 갈래. 자동 재시도 없이 launch 화면의 다시 시도 버튼으로만 다시 합니다.
final entryStateProvider =
    AsyncNotifierProvider<EntryController, EntrySnapshot>(
      EntryController.new,
      retry: (_, _) => null,
    );

/// 계산된 진입 갈래. 계산 전이거나 실패했으면 null입니다.
final entryProvider = Provider<EntryState?>(
  (ref) => ref.watch(entryStateProvider).value?.entry,
);

/// 로그인한 사용자의 내 정보. 로그아웃이거나 아직 계산 전이면 null입니다.
final meProvider = Provider<Me?>(
  (ref) => ref.watch(entryStateProvider).value?.me,
);

/// 진입 계산이 받은 앱 설정(`getAppConfig`). 계산 전이거나 받지 못했으면 null입니다.
///
/// 법적 문서 주소(`legalLinksProvider`)가 다시 부르지 않고 이 값을 씁니다.
final entryAppConfigProvider = Provider<AppConfig?>(
  (ref) => ref.watch(entryStateProvider).value?.config,
);

/// 이번 앱 실행에서 거친 광고 동의(D157 ①, AQ4-A1).
///
/// 동의는 실행마다 한 번 확인하므로 기기에 남기지 않고 메모리에만 둡니다. 상태는 거친
/// 결과이고, 거치기 전이면 null입니다. 진입 계산이 여러 번 겹쳐도 SDK는 한 번만 부릅니다.
class AdConsentSession extends Notifier<AdConsentResult?> {
  Future<AdConsentResult>? _gathering;

  @override
  AdConsentResult? build() {
    // 다시 만들어질 때(테스트의 invalidate) 같은 객체를 쓸 수 있어 진행 기록도 비웁니다.
    _gathering = null;
    return null;
  }

  /// 이번 실행의 광고 동의를 거칩니다. 이미 거쳤거나 거치는 중이면 그 결과를 돌려줍니다.
  ///
  /// 동의 창이 뜨기 직전 [adConsentWindowProvider]를 켭니다. launch는 그때 표지를 거둬 창이
  /// 스플래시 모습 위에 뜨지 않습니다(D157 ⑦, V150). 다음 화면으로 넘어가면 launch가 사라지므로
  /// 끄지 않습니다.
  Future<AdConsentResult> gather() => _gathering ??= ref
      .read(adConsentProvider)
      .gather(
        beforeWindow: () => ref.read(adConsentWindowProvider.notifier).open(),
      )
      .then((result) => state = result);
}

/// 이번 실행에서 광고 동의 창(UMP, iOS는 IDFA 안내와 ATT)이 떴는지.
class AdConsentWindow extends Notifier<bool> {
  @override
  bool build() => false;

  /// 창이 뜹니다.
  void open() => state = true;
}

/// 이번 실행에서 광고 동의 창이 떴는지. launch가 표지를 거두는 데 씁니다(D157 ⑦).
final adConsentWindowProvider = NotifierProvider<AdConsentWindow, bool>(
  AdConsentWindow.new,
);

/// 이번 실행의 광고 동의 상태.
final adConsentSessionProvider =
    NotifierProvider<AdConsentSession, AdConsentResult?>(AdConsentSession.new);

/// 이번 실행에서 광고 동의를 거쳤는지. 배너는 거친 뒤에 불러옵니다.
final adConsentGivenProvider = Provider<bool>(
  (ref) => ref.watch(adConsentSessionProvider) != null,
);

/// 앱 루트 `ProviderScope`에 넣는 override. 계정 id를 [meProvider]에서 채웁니다.
final List<Override> entryOverrides = [
  signedInAccountIdProvider.overrideWith(
    (ref) => ref.watch(meProvider.select((me) => me?.accountId)),
  ),
  currentAccountIdProvider.overrideWith((ref) {
    final me = ref.watch(meProvider);
    if (me == null) {
      throw StateError('로그아웃 상태에서는 계정 id가 없습니다.');
    }
    return me.accountId;
  }),
];
