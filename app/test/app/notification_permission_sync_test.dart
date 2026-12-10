import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/device_registrar.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/notification_permission_sync.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/birth.dart';
import 'package:myungli_diary/core/api/gen/model/birth_place.dart';
import 'package:myungli_diary/core/api/gen/model/birth_time.dart';
import 'package:myungli_diary/core/api/gen/model/calendar_type.dart';
import 'package:myungli_diary/core/api/gen/model/device.dart';
import 'package:myungli_diary/core/api/gen/model/device_input.dart';
import 'package:myungli_diary/core/api/gen/model/language.dart';
import 'package:myungli_diary/core/api/gen/model/lunar_or_solar_date.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/profile.dart';
import 'package:myungli_diary/core/api/gen/model/profile_patch.dart';
import 'package:myungli_diary/core/api/gen/model/profile_response.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/core/storage/cache_store.dart';
import 'package:myungli_diary/features/profile/application/profile_providers.dart';

import '../support/app_harness.dart';

Profile _profile(NotificationSettingStatusEnum status) => Profile(
  honorific: '하늘',
  language: Language.ko,
  currentTimezone: 'Asia/Seoul',
  birth: Birth(
    calendar: CalendarType.solar,
    date: LunarOrSolarDate(year: 1990, month: 1, day: 1),
    isLeapMonth: false,
    time: BirthTime(status: BirthTimeStatusEnum.unknown),
    gender: BirthGenderEnum.female,
    timezone: 'Asia/Seoul',
    place: BirthPlace(status: BirthPlaceStatusEnum.notAsked),
  ),
  notification: NotificationSetting(
    status: status,
    time: status == NotificationSettingStatusEnum.enabled ? '08:00' : null,
  ),
);

DioException _offline() => DioException(
  requestOptions: RequestOptions(),
  type: DioExceptionType.connectionError,
);

/// 프로필 받기·저장과 기기 등록을 흉내 냅니다.
final class _Api implements DefaultApi {
  new(this.serverProfile);

  /// `getProfile` 응답. null이면 오프라인으로 실패합니다.
  Profile? serverProfile;
  int profileFetches = 0;

  /// 알림 설정을 바꾼 저장. 시간대 동기화 저장은 세지 않습니다.
  final patches = <ProfilePatch>[];
  final registered = <String>[];

  @override
  Future<Response<Profile>> getProfile({
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    profileFetches++;
    final profile = serverProfile;
    if (profile == null) throw _offline();
    return Response(
      requestOptions: RequestOptions(),
      statusCode: 200,
      data: profile,
    );
  }

  @override
  Future<Response<ProfileResponse>> updateProfile({
    required ProfilePatch profilePatch,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    if (serverProfile == null) throw _offline();
    if (profilePatch.notification != null) patches.add(profilePatch);
    final updated = Profile(
      honorific: serverProfile!.honorific,
      language: serverProfile!.language,
      birth: serverProfile!.birth,
      currentTimezone:
          profilePatch.currentTimezone ?? serverProfile!.currentTimezone,
      notification: profilePatch.notification ?? serverProfile!.notification,
    );
    serverProfile = updated;
    return Response(
      requestOptions: RequestOptions(),
      statusCode: 200,
      data: ProfileResponse(profile: updated, warnings: const []),
    );
  }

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
    // 이 테스트의 등록은 늘 토큰을 보냅니다.
    registered.add(deviceInput.fcmToken!);
    return Response(
      requestOptions: RequestOptions(),
      statusCode: 201,
      data: Device(
        id: 'device-${deviceInput.fcmToken}',
        platform: deviceInput.platform,
        notification: NotificationSetting(
          status: NotificationSettingStatusEnum.notAsked,
        ),
      ),
    );
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 진입 상태를 테스트가 바꿉니다.
final class _EntryHolder extends Notifier<EntryState?> {
  @override
  EntryState? build() => EntryState.signedOut;

  // ignore: use_setters_to_change_properties, 테스트가 호출하는 설정 함수
  void set(EntryState? value) => state = value;
}

final _entryHolderProvider = NotifierProvider<_EntryHolder, EntryState?>(
  _EntryHolder.new,
);

const _accountId = '0b7c2f1e-3d4a-4b5c-8d9e-0f1a2b3c4d5e';

final class _Harness {
  /// server 알림 설정 [server], 묻기 전 OS 권한 [permission], 물으면 허락할지 [grants].
  new({
    NotificationSettingStatusEnum? server =
        NotificationSettingStatusEnum.enabled,
    PushPermission permission = PushPermission.notDetermined,
    bool grants = true,
  }) : api = _Api(server == null ? null : _profile(server)),
       push = FakePushMessaging(
         permissionGranted: grants,
         initialPermission: permission,
       ) {
    container = ProviderContainer(
      overrides: [
        ...testOverrides(),
        entryProvider.overrideWith((ref) => ref.watch(_entryHolderProvider)),
        pushMessagingProvider.overrideWithValue(push),
        restClientProvider.overrideWithValue(api),
        crashReporterProvider.overrideWithValue(reporter),
        targetPlatformProvider.overrideWithValue(TargetPlatform.iOS),
        currentAccountIdProvider.overrideWithValue(_accountId),
      ],
    );
    // 앱 루트처럼 둘 다 붙들어 둡니다.
    container
      ..read(deviceRegistrarProvider)
      ..read(notificationPermissionSyncProvider);
  }

  final _Api api;
  final FakePushMessaging push;
  final reporter = FakeCrashReporter();
  late final ProviderContainer container;

  /// 진입을 [entry]로 바꾸고 걸린 맞추기와 등록이 끝날 때까지 기다립니다.
  Future<void> enter(EntryState entry) async {
    container.read(_entryHolderProvider.notifier).set(entry);
    await pumpEventQueue();
    await container.read(notificationPermissionSyncProvider).idle;
    await container.read(deviceRegistrarProvider).idle;
    await pumpEventQueue();
  }

  Future<NotificationSettingStatusEnum?> cachedStatus() async =>
      (await container.read(profileRepositoryProvider).cached())
          ?.notification
          .status;

  void dispose() => container.dispose();
}

void main() {
  late _Harness h;

  tearDown(() => h.dispose());

  group('server enabled, OS 미정(기존 계정 재설치 뒤 로그인, #1625)', () {
    test('권한을 묻고 허락하면 기기를 등록하고 설정은 그대로', () async {
      h = _Harness();
      await h.enter(EntryState.ready);
      expect(h.push.permissionRequests, 1);
      expect(h.api.registered, ['fake-push-token']);
      expect(h.api.patches, isEmpty);
      expect(h.reporter.errors, isEmpty);
    });

    test('거절하면 disabled로 저장하고 등록하지 않음', () async {
      h = _Harness(grants: false);
      await h.enter(EntryState.ready);
      expect(h.push.permissionRequests, 1);
      expect(h.api.registered, isEmpty);
      expect(
        h.api.patches.single.notification?.status,
        NotificationSettingStatusEnum.disabled,
      );
      expect(await h.cachedStatus(), NotificationSettingStatusEnum.disabled);
    });

    test('ready 전(동의, notify-ask, 광고 동의)에는 묻지 않음', () async {
      h = _Harness();
      for (final entry in [
        EntryState.consentRequired,
        EntryState.notifyAskRequired,
        EntryState.adConsentRequired,
      ]) {
        await h.enter(entry);
      }
      expect(h.push.permissionRequests, 0);
      expect(h.api.profileFetches, 0);
    });

    test('거절해 disabled가 된 뒤 다시 ready가 돼도 묻지 않음', () async {
      h = _Harness(grants: false);
      await h.enter(EntryState.ready);
      await h.enter(EntryState.adConsentRequired);
      await h.enter(EntryState.ready);
      expect(h.push.permissionRequests, 1);
      expect(h.api.patches, hasLength(1));
    });
  });

  test('server enabled, OS 거절이면 묻지 않고 disabled로 맞춤', () async {
    h = _Harness(permission: PushPermission.denied);
    await h.enter(EntryState.ready);
    expect(h.push.permissionRequests, 0);
    expect(h.api.registered, isEmpty);
    expect(
      h.api.patches.single.notification?.status,
      NotificationSettingStatusEnum.disabled,
    );
  });

  test('OS 허락이면 프로필을 보지 않고 등록은 registrar가 함', () async {
    h = _Harness(permission: PushPermission.granted);
    await h.enter(EntryState.ready);
    expect(h.api.profileFetches, 0);
    expect(h.push.permissionRequests, 0);
    expect(h.api.patches, isEmpty);
    expect(h.api.registered, ['fake-push-token']);
  });

  for (final status in [
    NotificationSettingStatusEnum.disabled,
    NotificationSettingStatusEnum.notAsked,
  ]) {
    test('server ${status.value}이면 OS 미정이어도 묻지 않고 바꾸지 않음', () async {
      h = _Harness(server: status);
      await h.enter(EntryState.ready);
      expect(h.push.permissionRequests, 0);
      expect(h.api.patches, isEmpty);
      expect(h.api.registered, isEmpty);
    });
  }

  test('사본이 있으면 server에서 다시 받지 않음', () async {
    h = _Harness(permission: PushPermission.denied);
    await h.container.read(profileRepositoryProvider).fetch();
    await h.enter(EntryState.ready);
    expect(h.api.profileFetches, 1);
    expect(h.api.patches, hasLength(1));
  });

  test('프로필을 받지 못하면(오프라인) 조용히 넘기고 다음 ready에 다시 맞춤', () async {
    h = _Harness(server: null);
    await h.enter(EntryState.ready);
    expect(h.push.permissionRequests, 0);
    expect(h.reporter.errors, isEmpty);

    h.api.serverProfile = _profile(NotificationSettingStatusEnum.enabled);
    await h.enter(EntryState.adConsentRequired);
    await h.enter(EntryState.ready);
    expect(h.push.permissionRequests, 1);
    expect(h.api.registered, ['fake-push-token']);
  });
}
