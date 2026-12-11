import 'dart:async';

import 'package:dio/dio.dart';
import 'package:drift/native.dart';
import 'package:flutter/foundation.dart' show TargetPlatform;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show ProviderException;
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/pending_revocations.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/app/splash/splash_open_gate.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/api/gen/model/device.dart';
import 'package:myungli_diary/core/api/gen/model/device_input.dart';
import 'package:myungli_diary/core/api/gen/model/device_platform.dart';
import 'package:myungli_diary/core/api/gen/model/legal_links.dart';
import 'package:myungli_diary/core/api/gen/model/me.dart';
import 'package:myungli_diary/core/api/gen/model/minimum_version.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/refresh_request.dart';
import 'package:myungli_diary/core/api/gen/model/token_pair.dart';
import 'package:myungli_diary/core/api/token_store.dart';
import 'package:myungli_diary/core/platform/ad_consent.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/core/storage/app_database.dart';
import 'package:myungli_diary/core/storage/cache_store.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:myungli_diary/core/storage/secure_store.dart';
import 'package:myungli_diary/testing/covers.dart';
import 'package:pub_semver/pub_semver.dart';

Me meWith({
  bool consentRequired = false,
  bool hasProfile = true,
  String accountId = 'acc-1',
  List<String> requiredDocuments = const [],
}) => Me.fromJson({
  'accountId': accountId,
  'consentRequired': consentRequired,
  'requiredConsents': [
    for (final document in requiredDocuments)
      {'document': document, 'version': '2026-10-01'},
  ],
  'hasProfile': hasProfile,
  'adFree': {'active': false},
  'insight': {'active': false},
});

EntryState compute({
  String app = '1.0.0',
  String minimum = '1.0.0',
  bool hasSession = true,
  Me? me,
  bool adConsentDone = true,
  bool deviceNotificationUndecided = false,
}) => computeEntry(
  appVersion: Version.parse(app),
  minimumVersion: Version.parse(minimum),
  hasSession: hasSession,
  me: me,
  adConsentDone: adConsentDone,
  deviceNotificationUndecided: deviceNotificationUndecided,
);

/// 계약 draft.10 `AppConfig.legal` 필수 값(이 테스트는 쓰지 않음).
final _legal = LegalLinks(
  terms: 'https://example.com/legal/terms',
  privacy: 'https://example.com/legal/privacy',
);

void main() {
  group('computeEntry', () {
    test('최소 버전과 같은 버전은 통과합니다', () {
      expect(compute(me: meWith()), EntryState.ready);
    });

    test('최소 버전보다 낮으면 forceUpdate이고 다른 조건보다 먼저입니다', () {
      expect(
        compute(minimum: '1.0.1', hasSession: false),
        EntryState.forceUpdate,
      );
      expect(
        compute(
          minimum: '1.0.1',
          me: meWith(consentRequired: true, hasProfile: false),
          adConsentDone: false,
        ),
        EntryState.forceUpdate,
      );
    });

    test('세션이 없으면 signedOut', () {
      expect(compute(hasSession: false), EntryState.signedOut);
    });

    test('세션은 있어도 me가 없으면 signedOut', () {
      expect(compute(), EntryState.signedOut);
    });

    test('세션이 없으면 나머지 조건과 상관없이 signedOut', () {
      expect(
        compute(hasSession: false, me: meWith(), adConsentDone: false),
        EntryState.signedOut,
      );
    });

    test('forceUpdate는 세션이 있고 모든 조건이 갖춰져도 우선합니다', () {
      expect(compute(minimum: '1.0.1', me: meWith()), EntryState.forceUpdate);
    });

    test('약관 미동의는 프로필 없음·광고 동의 전보다 먼저입니다', () {
      expect(
        compute(me: meWith(consentRequired: true, hasProfile: false)),
        EntryState.consentRequired,
      );
      expect(
        compute(me: meWith(consentRequired: true), adConsentDone: false),
        EntryState.consentRequired,
      );
    });

    test('이 앱이 모르는 필수 동의 문서가 있으면 forceUpdate(A66)', () {
      // 열린 enum ConsentDocument.document의 모르는 문서는 그릴 수도 보낼 수도 없어,
      // 동의 화면이 막다른 길이 되지 않게 그 문서를 아는 앱으로 업데이트하게 합니다.
      expect(
        compute(
          me: meWith(
            consentRequired: true,
            requiredDocuments: ['terms', 'added_after_freeze'],
          ),
        ),
        EntryState.forceUpdate,
      );
      expect(
        compute(
          me: meWith(
            consentRequired: true,
            hasProfile: false,
            requiredDocuments: ['added_after_freeze'],
          ),
          adConsentDone: false,
        ),
        EntryState.forceUpdate,
      );
    });

    test('업데이트 사유: 모르는 필수 문서면 consent, 아니면 version(W45)', () {
      expect(
        forceUpdateReasonOf(
          meWith(
            consentRequired: true,
            requiredDocuments: ['terms', 'added_after_freeze'],
          ),
        ),
        ForceUpdateReason.consent,
      );
      // 버전이 낮으면 진입 계산이 내 정보를 받지 않습니다.
      expect(forceUpdateReasonOf(null), ForceUpdateReason.version);
      expect(
        forceUpdateReasonOf(meWith(requiredDocuments: ['added_after_freeze'])),
        ForceUpdateReason.version,
      );
    });

    test('아는 문서만 필수면 consentRequired 그대로', () {
      expect(
        compute(
          me: meWith(
            consentRequired: true,
            requiredDocuments: ['terms', 'privacy'],
          ),
        ),
        EntryState.consentRequired,
      );
    });

    test('동의가 필요 없으면 모르는 문서가 목록에 있어도 업데이트를 강제하지 않음', () {
      expect(
        compute(me: meWith(requiredDocuments: ['added_after_freeze'])),
        EntryState.ready,
      );
    });

    test('모르는 필수 문서가 있어도 로그아웃은 signedOut이 먼저', () {
      final me = meWith(
        consentRequired: true,
        requiredDocuments: ['added_after_freeze'],
      );
      expect(compute(hasSession: false, me: me), EntryState.signedOut);
    });

    test('프로필이 없으면 광고 동의 전보다 먼저 profileRequired', () {
      expect(
        compute(me: meWith(hasProfile: false)),
        EntryState.profileRequired,
      );
      expect(
        compute(me: meWith(hasProfile: false), adConsentDone: false),
        EntryState.profileRequired,
      );
    });

    test(
      '프로필이 있고 알림 허락 대기가 아니며(기본값 false) 이 기기 광고 동의 전이면 adConsentRequired',
      () {
        expect(
          compute(me: meWith(), adConsentDone: false),
          EntryState.adConsentRequired,
        );
      },
    );

    test('이 기기 알림 미정이면 광고 동의 전보다 먼저 notifyAskRequired (D157 ②)', () {
      expect(
        compute(
          me: meWith(),
          deviceNotificationUndecided: true,
          adConsentDone: false,
        ),
        EntryState.notifyAskRequired,
      );
      expect(
        compute(me: meWith(), deviceNotificationUndecided: true),
        EntryState.notifyAskRequired,
      );
    });

    test('약관 미동의, 프로필 없음은 이 기기 알림 미정보다 먼저입니다', () {
      expect(
        compute(
          me: meWith(consentRequired: true),
          deviceNotificationUndecided: true,
        ),
        EntryState.consentRequired,
      );
      expect(
        compute(
          me: meWith(hasProfile: false),
          deviceNotificationUndecided: true,
        ),
        EntryState.profileRequired,
      );
    });

    test('로그아웃이면 이 기기 알림과 상관없이 signedOut', () {
      expect(
        compute(hasSession: false, deviceNotificationUndecided: true),
        EntryState.signedOut,
      );
    });

    test('모두 갖추면 ready', () {
      expect(compute(me: meWith()), EntryState.ready);
    });

    test('빌드 번호는 버전 비교에 영향이 없습니다', () {
      expect(parseAppVersion('1.0.0+2'), Version.parse('1.0.0'));
      expect(() => parseAppVersion('x.y'), throwsFormatException);
    });

    test('minimumVersionFor는 android만 android 값, 나머지는 iOS 값', () {
      final config = AppConfig(
        minimumVersion: MinimumVersion(ios: '1.0.0', android: '2.0.0'),
        legal: _legal,
      );
      expect(minimumVersionFor(config, TargetPlatform.android), '2.0.0');
      expect(minimumVersionFor(config, TargetPlatform.iOS), '1.0.0');
    });
  });

  group('entryStateProvider', () {
    late AppDatabase database;
    late _Api api;
    late TokenStore tokens;
    late _MemorySecureStore secure;
    late FakeAdConsentCounter consent;

    setUp(() async {
      database = AppDatabase.forExecutor(NativeDatabase.memory());
      api = _Api();
      secure = _MemorySecureStore();
      tokens = TokenStore(_MemorySecureStore());
      consent = FakeAdConsentCounter();
      // 이 기기에 이미 설치돼 실행된 적이 있는 상태입니다.
      await DeviceFlagsStore(database).writeBool(installedKey, value: true);
    });

    tearDown(() async {
      await tokens.dispose();
      await database.close();
    });

    ProviderContainer container({
      String version = '1.0.0',
      TargetPlatform platform = TargetPlatform.iOS,
      PushMessaging? push,
    }) {
      final c = ProviderContainer(
        overrides: [
          if (push != null) pushMessagingProvider.overrideWithValue(push),
          restClientProvider.overrideWithValue(api),
          tokenStoreProvider.overrideWithValue(tokens),
          secureStoreProvider.overrideWithValue(secure),
          appDatabaseProvider.overrideWithValue(database),
          adConsentProvider.overrideWithValue(consent),
          targetPlatformProvider.overrideWithValue(platform),
          appVersionProvider.overrideWith((ref) => parseAppVersion(version)),
          ...entryOverrides,
        ],
      );
      addTearDown(c.dispose);
      return c;
    }

    Future<void> signIn() async {
      await tokens.save(_pair);
    }

    test('세션이 없으면 getMe를 부르지 않고 signedOut', () async {
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.signedOut,
      );
      expect(api.meCalls, 0);
    });

    test('설치 표시가 없으면(다시 설치) 이전 설치의 토큰을 버리고 signedOut', () async {
      await signIn();
      await (database.delete(
        database.deviceFlags,
      )..where((t) => t.key.equals(installedKey))).go();
      final events = <AuthEvent>[];
      tokens.events.listen(events.add);
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.signedOut,
      );
      expect(api.meCalls, 0);
      expect(await tokens.refreshToken(), isNull);
      expect(events, isEmpty, reason: '정리할 이전 데이터가 없어 로그아웃이 아닙니다');
      expect(await DeviceFlagsStore(database).readBool(installedKey), isTrue);
    });

    test('설치 표시가 있으면 토큰을 그대로 씁니다', () async {
      await signIn();
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
      expect(await tokens.refreshToken(), 'refresh');
    });

    test('getAppConfig가 실패하면 AsyncError', () async {
      api.configError = DioException.connectionError(
        requestOptions: RequestOptions(),
        reason: 'offline',
      );
      final c = container();
      await expectLater(
        c.read(entryStateProvider.future),
        throwsA(isA<OfflineError>()),
      );
      expect(c.read(entryStateProvider), isA<AsyncError<EntrySnapshot>>());
    });

    test('getMe가 401이면 signedOut', () async {
      await signIn();
      api.meError = _status(401);
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.signedOut,
      );
    });

    test('getMe가 401이면 남은 토큰을 지우고 signedOut 이벤트를 냅니다', () async {
      await signIn();
      api.meError = _status(401);
      final events = <AuthEvent>[];
      tokens.events.listen(events.add);
      final c = container();
      await c.read(entryStateProvider.future);
      await Future<void>.delayed(Duration.zero);
      expect(tokens.accessToken, isNull);
      expect(await tokens.refreshToken(), isNull);
      expect(events, contains(AuthEvent.signedOut));
      expect(api.logoutTokens, isEmpty, reason: '거부된 토큰으로는 폐기를 부르지 않습니다');
    });

    test('getMe 401 전에 이미 로그아웃됐으면 signedOut을 다시 내지 않습니다', () async {
      await signIn();
      // interceptor가 refresh 거부로 이미 로그아웃한 경우입니다.
      api
        ..meError = _status(401)
        ..beforeMeError = tokens.signOut;
      final events = <AuthEvent>[];
      tokens.events.listen(events.add);
      final c = container();
      // 앱에서는 라우터가 듣고 있어 계산 중 무효화되면 다시 계산합니다.
      final signedOut = Completer<void>();
      c.listen(entryStateProvider, (_, next) {
        if (next.value?.entry == EntryState.signedOut &&
            !signedOut.isCompleted) {
          signedOut.complete();
        }
      }, fireImmediately: true);
      await signedOut.future;
      await Future<void>.delayed(Duration.zero);
      expect(events, [AuthEvent.signedOut]);
    });

    test('getMe가 그 밖의 오류면 AsyncError', () async {
      await signIn();
      api.meError = _status(500);
      final c = container();
      await expectLater(
        c.read(entryStateProvider.future),
        throwsA(isA<AppError>()),
      );
    });

    test('낮은 앱 버전이면 forceUpdate', () async {
      await signIn();
      final c = container(version: '0.9.0');
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.forceUpdate,
      );
    });

    test('광고 동의는 실행마다 한 번: 같은 실행에서는 다시 부르지 않고 새 실행에서 다시 확인', () async {
      await signIn();
      consent.result = AdConsentResult.nonPersonalized;
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
      expect(consent.calls, 1);
      expect(c.read(adConsentSessionProvider), AdConsentResult.nonPersonalized);
      expect(c.read(adConsentGivenProvider), isTrue);

      await c.read(entryStateProvider.notifier).refresh();
      expect(consent.calls, 1);

      // 앱을 다시 실행하면(새 container) 이미 설치한 기기도 다시 확인합니다(D157 ①, #1642).
      final next = container();
      expect(
        (await next.read(entryStateProvider.future)).entry,
        EntryState.ready,
      );
      expect(consent.calls, 2);
    });

    test('광고 동의 창은 열림 애니메이션이 책을 거둔 뒤에 뜹니다(D157 ⑦, V151)', () async {
      await signIn();
      final quiet = container();
      quiet.read(splashOpenGateProvider.notifier).attach();
      await quiet.read(entryStateProvider.future);
      expect(quiet.read(splashOpenGateProvider), isFalse);

      consent.showsWindow = true;
      final shown = container();
      final gate = shown.read(splashOpenGateProvider.notifier)..attach();
      var computed = false;
      unawaited(
        shown.read(entryStateProvider.future).then((_) => computed = true),
      );
      await pumpEventQueue();
      expect(shown.read(splashOpenGateProvider), isTrue);
      expect(computed, isFalse);

      gate.markCleared();
      await pumpEventQueue();
      expect(computed, isTrue);
    });

    test('열림 덮개가 없으면(이미 다음 화면) 창을 미루지 않습니다', () async {
      await signIn();
      consent.showsWindow = true;
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
    });

    test('진입 계산이 겹쳐도 광고 동의 SDK는 한 번만 부릅니다', () async {
      await signIn();
      final c = container();
      final session = c.read(adConsentSessionProvider.notifier);
      await Future.wait([session.gather(), session.gather()]);
      expect(consent.calls, 1);
    });

    test('이 기기 알림이 미정이면 광고 동의를 묻지 않고 notifyAskRequired(D157 ②)', () async {
      await signIn();
      api.deviceNotification = NotificationSetting(
        status: NotificationSettingStatusEnum.notAsked,
      );
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.notifyAskRequired,
      );
      expect(consent.calls, 0);
      expect(c.read(adConsentGivenProvider), isFalse);
      // 권한이 없어도 설치 id로 토큰 없이 등록합니다(D157 ③).
      expect(api.registered.single.installationId, isNotNull);
      expect(api.registered.single.fcmToken, isNull);

      // notify-ask가 이 기기 알림을 정하면 그때 광고 동의를 받습니다.
      await c
          .read(thisDeviceProvider.notifier)
          .updateNotification(
            NotificationSetting(status: NotificationSettingStatusEnum.disabled),
          );
      await c.read(entryStateProvider.notifier).refresh();
      expect(c.read(entryProvider), EntryState.ready);
      expect(consent.calls, 1);
      // 같은 실행에서는 다시 등록하지 않습니다.
      expect(api.registered, hasLength(1));
    });

    group('켬인데 OS 알림 권한이 꺼져 있으면(D157 ⑥ 보완, #1699)', () {
      final enabled = NotificationSetting(
        status: NotificationSettingStatusEnum.enabled,
        time: '07:00',
      );

      test('실행 확인에서 이 기기 알림을 끔으로 저장합니다', () async {
        covers(const Covers(decisions: ['D157']));
        await signIn();
        api.deviceNotification = enabled;
        final c = container(
          push: FakePushMessaging(initialPermission: PushPermission.denied),
        );
        expect(
          (await c.read(entryStateProvider.future)).entry,
          EntryState.ready,
        );
        await pumpEventQueue();
        expect(api.notificationUpdates.map((n) => n.status), [
          NotificationSettingStatusEnum.disabled,
        ]);
        expect(
          c.read(thisDeviceProvider)!.notification.status,
          NotificationSettingStatusEnum.disabled,
        );
      });

      test('권한이 허용이면 그대로 둡니다', () async {
        await signIn();
        api.deviceNotification = enabled;
        final c = container(
          push: FakePushMessaging(initialPermission: PushPermission.granted),
        );
        await c.read(entryStateProvider.future);
        await pumpEventQueue();
        expect(api.notificationUpdates, isEmpty);
        expect(
          c.read(thisDeviceProvider)!.notification.status,
          NotificationSettingStatusEnum.enabled,
        );
      });

      test('끔이면 권한이 다시 허용돼도 켜지 않습니다', () async {
        await signIn();
        final c = container(
          push: FakePushMessaging(initialPermission: PushPermission.granted),
        );
        await c.read(entryStateProvider.future);
        await c.read(thisDeviceProvider.notifier).disableIfPermissionOff();
        expect(api.notificationUpdates, isEmpty);
        expect(
          c.read(thisDeviceProvider)!.notification.status,
          NotificationSettingStatusEnum.disabled,
        );
      });

      test('저장이 실패해도 진입을 막지 않습니다', () async {
        await signIn();
        api
          ..deviceNotification = enabled
          ..notificationError = DioException.connectionError(
            requestOptions: RequestOptions(),
            reason: 'offline',
          );
        final c = container(
          push: FakePushMessaging(initialPermission: PushPermission.denied),
        );
        expect(
          (await c.read(entryStateProvider.future)).entry,
          EntryState.ready,
        );
        await pumpEventQueue();
        expect(
          c.read(thisDeviceProvider)!.notification.status,
          NotificationSettingStatusEnum.enabled,
        );
      });
    });

    test('기기 등록이 실패하면 막지 않고 notify-ask 없이 갑니다', () async {
      await signIn();
      api.registerError = DioException.connectionError(
        requestOptions: RequestOptions(),
        reason: 'offline',
      );
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
    });

    test('프로필이 없으면 기기를 등록하지 않습니다', () async {
      await signIn();
      api.me = meWith(hasProfile: false);
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.profileRequired,
      );
      expect(api.registered, isEmpty);
    });

    test('오프라인 로그아웃으로 남은 세션을 진입 계산 앞에서 먼저 폐기합니다(D157 ④)', () async {
      await signIn();
      final c = container();
      await c
          .read(pendingRevocationsProvider)
          .recordIfRetryable(
            'old-refresh',
            DioException.connectionError(
              requestOptions: RequestOptions(),
              reason: 'offline',
            ),
          );
      await c.read(entryStateProvider.future);
      expect(api.refreshedTokens, ['old-refresh']);
      expect(api.logoutTokens, ['old-refresh-next']);

      // 폐기했으므로 다음 계산에서는 다시 보내지 않습니다.
      await c.read(entryStateProvider.notifier).refresh();
      expect(api.refreshedTokens, hasLength(1));
    });

    test('me 계정 id가 currentAccountIdProvider로 이어집니다', () async {
      await signIn();
      api.me = meWith(accountId: 'acc-9');
      final c = container();
      await c.read(entryStateProvider.future);
      expect(c.read(currentAccountIdProvider), 'acc-9');
    });

    test('로그아웃 상태에서 currentAccountIdProvider는 StateError', () async {
      final c = container();
      await c.read(entryStateProvider.future);
      expect(
        () => c.read(currentAccountIdProvider),
        throwsA(
          isA<ProviderException>().having(
            (e) => e.exception,
            'exception',
            isA<StateError>(),
          ),
        ),
      );
    });

    test('signedOut 이벤트를 받으면 다시 계산합니다', () async {
      await signIn();
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
      final configCallsBefore = api.configCalls;
      final signedOut = Completer<void>();
      var sawLoading = false;
      c.listen(entryStateProvider, (_, next) {
        sawLoading |= next.isLoading;
        // 로그아웃 직후 값에 이어, 다시 계산(loading)을 거친 결과가 와야 끝납니다.
        if (sawLoading &&
            next.value?.entry == EntryState.signedOut &&
            !next.isLoading &&
            !signedOut.isCompleted) {
          signedOut.complete();
        }
      });
      await tokens.signOut();
      await signedOut.future;
      expect(c.read(meProvider), isNull);
      expect(api.configCalls, greaterThan(configCallsBefore));
      expect(sawLoading, isTrue);
      expect(c.read(meProvider), isNull);
    });

    test('snapshot은 받은 앱 설정을 담고, 로그아웃 직후 값에도 이전 설정이 남습니다(D80)', () async {
      await signIn();
      final c = container();
      final ready = await c.read(entryStateProvider.future);
      expect(ready.config?.legal, _legal);
      expect(c.read(entryAppConfigProvider)?.legal, _legal);

      // 로그아웃 이벤트 직후(다시 계산 전) 값도 법적 문서 주소를 잃지 않습니다.
      final interim = <AppConfig?>[];
      c.listen(entryStateProvider, (_, next) {
        if (next.value?.entry == EntryState.signedOut) {
          interim.add(next.value?.config);
        }
      });
      await tokens.signOut();
      // 토큰 이벤트는 비동기로 옵니다.
      await pumpEventQueue();
      expect(interim, isNotEmpty);
      expect(interim.first?.legal, _legal);
      final signedOut = await c.read(entryStateProvider.future);
      expect(signedOut.config?.legal, _legal);
    });

    test('세션이 없어도 snapshot에 앱 설정이 있습니다', () async {
      expect(
        (await container().read(entryStateProvider.future)).config,
        isNotNull,
      );
    });

    test('consentRequired 이벤트를 받으면 다시 계산합니다', () async {
      await signIn();
      final c = container();
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
      api.me = meWith(consentRequired: true);
      final recomputed = Completer<void>();
      c.listen(entryStateProvider, (_, next) {
        if (next.value?.entry == EntryState.consentRequired) {
          recomputed.complete();
        }
      });
      tokens.notifyConsentRequired();
      await recomputed.future;
      expect(api.meCalls, 2);
      // 토큰은 그대로입니다(로그아웃이 아님).
      expect(tokens.accessToken, 'access');
    });

    test('problem 본문이 있는 401도 signedOut', () async {
      await signIn();
      api.meError = DioException.badResponse(
        statusCode: 401,
        requestOptions: RequestOptions(),
        response: Response<Object?>(
          requestOptions: RequestOptions(),
          statusCode: 401,
          headers: Headers.fromMap({
            Headers.contentTypeHeader: ['application/problem+json'],
          }),
          data: {'code': 'auth.unauthorized', 'status': 401},
        ),
      );
      final c = container();
      expect(
        (await c.read(entryStateProvider.future)).entry,
        EntryState.signedOut,
      );
    });

    test('플랫폼별 최소 버전: iOS 1.0.0 통과, Android 2.0.0 강제 업데이트', () async {
      await signIn();
      api.config = AppConfig(
        minimumVersion: MinimumVersion(ios: '1.0.0', android: '2.0.0'),
        legal: _legal,
      );
      final ios = container();
      expect(
        (await ios.read(entryStateProvider.future)).entry,
        EntryState.ready,
      );
      final android = container(platform: TargetPlatform.android);
      expect(
        (await android.read(entryStateProvider.future)).entry,
        EntryState.forceUpdate,
      );
    });

    test('빌드 번호가 붙은 앱 버전은 떼고 비교합니다', () async {
      await signIn();
      final c = container(version: '1.0.0+1');
      expect((await c.read(entryStateProvider.future)).entry, EntryState.ready);
    });

    test('해석할 수 없는 앱 버전은 AsyncError', () async {
      final c = container(version: 'abc');
      await expectLater(
        c.read(entryStateProvider.future),
        throwsA(isA<FormatException>()),
      );
    });

    test('build 진행 중 signedOut 이벤트가 오면 두 번째 계산 결과가 남습니다', () async {
      await signIn();
      final first = Completer<Me>();
      api.meQueue.add(first);
      final c = container();
      final signedOut = Completer<void>();
      c.listen(entryStateProvider, (_, next) {
        // 로그아웃 직후 값과 다시 계산한 결과가 모두 signedOut이라 여러 번 올 수 있습니다.
        if (next.value?.entry == EntryState.signedOut &&
            !signedOut.isCompleted) {
          signedOut.complete();
        }
      });
      // 첫 계산이 getMe에서 멈춘 동안 로그아웃됩니다.
      await Future<void>.delayed(const Duration(milliseconds: 50));
      await tokens.signOut();
      await signedOut.future;
      first.complete(meWith(accountId: 'old'));
      await Future<void>.delayed(const Duration(milliseconds: 50));
      expect(c.read(entryStateProvider).value?.entry, EntryState.signedOut);
      expect(c.read(meProvider), isNull);
    });

    test('성공한 뒤 refresh가 실패하면 이전 값을 유지한 채 hasError', () async {
      await signIn();
      final c = container();
      await c.read(entryStateProvider.future);
      api.meError = _status(500);
      await c.read(entryStateProvider.notifier).refresh();
      final state = c.read(entryStateProvider);
      expect(state.hasError, isTrue);
      expect(state.value?.entry, EntryState.ready);
    });

    test('dispose 뒤 refresh는 예외 없이 끝납니다', () async {
      await signIn();
      final c = container();
      await c.read(entryStateProvider.future);
      final notifier = c.read(entryStateProvider.notifier);
      c.dispose();
      await notifier.refresh();
    });

    test('refresh가 겹치면 마지막 요청의 결과만 반영합니다', () async {
      await signIn();
      final c = container();
      await c.read(entryStateProvider.future);
      final first = Completer<Me>();
      final second = Completer<Me>();
      api.meQueue.addAll([first, second]);
      final notifier = c.read(entryStateProvider.notifier);
      final firstRefresh = notifier.refresh();
      final secondRefresh = notifier.refresh();
      second.complete(meWith(accountId: 'new'));
      await secondRefresh;
      first.complete(meWith(accountId: 'old'));
      await firstRefresh;
      expect(c.read(meProvider)?.accountId, 'new');
    });
  });
}

final _pair = TokenPair(
  accessToken: 'access',
  accessTokenExpiresAt: DateTime.utc(2030),
  refreshToken: 'refresh',
  refreshTokenExpiresAt: DateTime.utc(2031),
);

class FakeAdConsentCounter implements AdConsent {
  int calls = 0;
  AdConsentResult result = AdConsentResult.personalized;

  /// true면 동의 창이 뜨는 실행입니다(창 직전 알림을 부름).
  bool showsWindow = false;

  @override
  Future<AdConsentResult> gather({
    Future<void> Function()? beforeWindow,
  }) async {
    calls++;
    if (showsWindow) await beforeWindow?.call();
    return result;
  }
}

DioException _status(int status) => DioException.badResponse(
  statusCode: status,
  requestOptions: RequestOptions(),
  response: Response<Object?>(
    requestOptions: RequestOptions(),
    statusCode: status,
  ),
);

class _MemorySecureStore implements SecureStore {
  final _values = <String, String>{};

  @override
  Future<String?> read(String key) async => _values[key];

  @override
  Future<void> write(String key, String value) async => _values[key] = value;

  @override
  Future<void> delete(String key) async => _values.remove(key);
}

class _Api implements DefaultApi {
  int meCalls = 0;
  int configCalls = 0;
  DioException? configError;
  DioException? meError;
  Future<void> Function()? beforeMeError;
  DioException? logoutError;
  final logoutTokens = <String>[];
  Me? me;
  AppConfig? config;
  final refreshedTokens = <String>[];

  @override
  Future<Response<TokenPair>> refreshToken({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    refreshedTokens.add(refreshRequest.refreshToken);
    return Response(
      requestOptions: RequestOptions(),
      data: TokenPair(
        accessToken: 'access',
        accessTokenExpiresAt: DateTime.utc(2030),
        refreshToken: '${refreshRequest.refreshToken}-next',
        refreshTokenExpiresAt: DateTime.utc(2031),
      ),
    );
  }

  /// 기기 등록이 돌려줄 이 기기의 알림. 기본은 이미 정한 값(꺼짐)입니다.
  NotificationSetting deviceNotification = NotificationSetting(
    status: NotificationSettingStatusEnum.disabled,
  );
  DioException? registerError;
  final registered = <DeviceInput>[];

  /// `updateDeviceNotification`이 던질 오류.
  DioException? notificationError;

  /// `updateDeviceNotification`로 저장한 알림 값들.
  final notificationUpdates = <NotificationSetting>[];

  @override
  Future<Response<Device>> registerDevice({
    required DeviceInput deviceInput,
    String? idempotencyKey,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    if (registerError != null) {
      throw registerError!;
    }
    registered.add(deviceInput);
    return Response(
      requestOptions: RequestOptions(),
      data: Device(
        id: 'device-1',
        platform: deviceInput.platform,
        notification: deviceNotification,
      ),
    );
  }

  @override
  Future<Response<Device>> updateDeviceNotification({
    required String id,
    required NotificationSetting notificationSetting,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    if (notificationError != null) {
      throw notificationError!;
    }
    deviceNotification = notificationSetting;
    notificationUpdates.add(notificationSetting);
    return Response(
      requestOptions: RequestOptions(),
      data: Device(
        id: id,
        platform: DevicePlatform.ios,
        notification: notificationSetting,
      ),
    );
  }

  final meQueue = <Completer<Me>>[];

  @override
  Future<Response<AppConfig>> getAppConfig({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    configCalls++;
    if (configError != null) {
      throw configError!;
    }
    return Response(
      requestOptions: RequestOptions(),
      data:
          config ??
          AppConfig(
            minimumVersion: MinimumVersion(ios: '1.0.0', android: '1.0.0'),
            legal: _legal,
          ),
    );
  }

  @override
  Future<Response<Me>> getMe({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    meCalls++;
    if (meError != null) {
      await beforeMeError?.call();
      throw meError!;
    }
    if (meQueue.isNotEmpty) {
      final gate = meQueue.removeAt(0);
      return Response(
        requestOptions: RequestOptions(),
        data: await gate.future,
      );
    }
    return Response(requestOptions: RequestOptions(), data: me ?? meWith());
  }

  @override
  Future<Response<void>> logout({
    required RefreshRequest refreshRequest,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    logoutTokens.add(refreshRequest.refreshToken);
    if (logoutError != null) {
      throw logoutError!;
    }
    return Response(requestOptions: RequestOptions(), statusCode: 204);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
