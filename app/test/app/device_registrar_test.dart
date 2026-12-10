import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/device_registrar.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/sign_out_cleaner.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/gen/api/default_api.dart';
import 'package:myungli_diary/core/api/gen/model/device.dart';
import 'package:myungli_diary/core/api/gen/model/device_input.dart';
import 'package:myungli_diary/core/api/gen/model/device_platform.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/token_pair.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:myungli_diary/core/storage/installation_id.dart';

import '../support/app_harness.dart';

/// 기기 등록, 알림 저장, 해제를 흉내 냅니다. 기기 id는 `device-<설치 id>`라 토큰이 바뀌어도
/// 같은 기기입니다(D157 ③).
final class _DeviceApi implements DefaultApi {
  final registered = <DeviceInput>[];
  final deleted = <String>[];

  /// 등록이 돌려줄 이 기기의 알림.
  NotificationSetting notification = NotificationSetting(
    status: NotificationSettingStatusEnum.notAsked,
  );

  /// `registerDevice`를 실패시키는 함수(던짐).
  Never Function()? failRegister;

  /// 있으면 `registerDevice`가 이것이 끝날 때까지 기다립니다.
  Completer<void>? registerGate;

  /// `registerDevice`가 처음 불리면 완료됩니다.
  final registerStarted = Completer<void>();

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
    if (!registerStarted.isCompleted) registerStarted.complete();
    await registerGate?.future;
    failRegister?.call();
    registered.add(deviceInput);
    return Response(
      requestOptions: RequestOptions(),
      statusCode: 201,
      data: Device(
        id: 'device-${deviceInput.installationId}',
        installationId: deviceInput.installationId,
        platform: deviceInput.platform,
        notification: notification,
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
    notification = notificationSetting;
    return Response(
      requestOptions: RequestOptions(),
      statusCode: 200,
      data: Device(
        id: id,
        platform: DevicePlatform.android,
        notification: notificationSetting,
      ),
    );
  }

  @override
  Future<Response<void>> deleteDevice({
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    deleted.add(id);
    return Response(requestOptions: RequestOptions(), statusCode: 204);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// 토큰과 권한을 바꿀 수 있는 푸시 대역.
final class _Push implements PushMessaging {
  new(this.current);

  String? current;

  /// OS 알림 권한이 허락됐는지.
  bool granted = true;
  final _refreshes = StreamController<String>.broadcast();

  /// 토큰을 바꾸고 변경 사건을 냅니다.
  void refresh(String token) {
    current = token;
    _refreshes.add(token);
  }

  @override
  Future<String?> token() async => current;

  @override
  Stream<String> get tokenRefreshes => _refreshes.stream;

  @override
  Stream<PushOpen> get opens => const Stream.empty();

  @override
  Future<PushOpen?> initialOpen() async => null;

  @override
  Future<bool> requestPermission() async => granted;

  @override
  Future<PushPermission> permission() async =>
      granted ? PushPermission.granted : PushPermission.notDetermined;

  /// [deleteToken]을 부른 횟수.
  int deletes = 0;

  /// SDK처럼 지금 토큰을 버리고, 다음 [token]은 새 토큰입니다.
  @override
  Future<void> deleteToken() async {
    deletes++;
    current = 'renewed-$deletes';
  }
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

final class _Harness {
  new({String? token = 't1', bool granted = true}) : push = _Push(token) {
    push.granted = granted;
    container = ProviderContainer(
      overrides: [
        ...testOverrides(),
        entryProvider.overrideWith((ref) => ref.watch(_entryHolderProvider)),
        pushMessagingProvider.overrideWithValue(push),
        restClientProvider.overrideWithValue(api),
        crashReporterProvider.overrideWithValue(reporter),
        targetPlatformProvider.overrideWithValue(TargetPlatform.android),
      ],
    );
  }

  final api = _DeviceApi();
  final _Push push;
  final reporter = FakeCrashReporter();
  late final ProviderContainer container;

  DeviceRegistrar get registrar => container.read(deviceRegistrarProvider);

  ThisDevice get device => container.read(thisDeviceProvider.notifier);

  Device? get current => container.read(thisDeviceProvider);

  /// registrar를 붙들어 진입, 토큰 변경을 듣게 합니다(앱 루트처럼).
  void start() => container.read(deviceRegistrarProvider);

  DeviceFlagsStore get flags => container.read(deviceFlagsStoreProvider);

  Future<String?> storedId() => flags.readString(registeredDeviceIdKey);

  Future<String> installationId() =>
      container.read(installationIdProvider.future);

  /// 진입을 [entry]로 바꾸고 그 뒤의 동기화가 끝날 때까지 기다립니다.
  Future<void> enter(EntryState entry) async {
    container.read(_entryHolderProvider.notifier).set(entry);
    await settle();
  }

  /// 걸려 있는 동기화가 모두 끝날 때까지 기다립니다.
  Future<void> settle() async {
    await pumpEventQueue();
    await registrar.idle;
    await pumpEventQueue();
  }

  void dispose() => container.dispose();
}

DioException _offline() => DioException(
  requestOptions: RequestOptions(),
  type: DioExceptionType.connectionError,
);

void main() {
  late _Harness h;

  tearDown(() => h.dispose());

  group('ThisDevice', () {
    test('알림 권한이 없으면 설치 id로 토큰 없이 등록합니다(D157 ③)', () async {
      h = _Harness(granted: false);
      final device = await h.device.ensure();
      final installationId = await h.installationId();
      expect(h.api.registered.single.installationId, installationId);
      expect(h.api.registered.single.fcmToken, isNull);
      expect(
        device.notification.status,
        NotificationSettingStatusEnum.notAsked,
      );
      expect(h.current, device);
      expect(await h.storedId(), 'device-$installationId');
    });

    test('알림 권한이 있으면 토큰과 함께 등록합니다', () async {
      h = _Harness();
      await h.device.ensure();
      expect(h.api.registered.single.fcmToken, 't1');
    });

    test('ensure는 이번 실행에서 한 번만 등록하고, 겹쳐 불러도 한 번입니다', () async {
      h = _Harness();
      await Future.wait([h.device.ensure(), h.device.ensure()]);
      await h.device.ensure();
      expect(h.api.registered, hasLength(1));
    });

    test('register는 앞선 등록이 끝난 뒤 지금 값으로 다시 등록합니다', () async {
      h = _Harness(granted: false);
      h.api.registerGate = Completer<void>();
      final first = h.device.ensure();
      await h.api.registerStarted.future;
      // 앞선 등록이 끝나기 전에 권한을 받았습니다.
      h.push.granted = true;
      final second = h.device.register();
      h.api.registerGate!.complete();
      await Future.wait([first, second]);
      expect(
        [for (final input in h.api.registered) input.fcmToken],
        [null, 't1'],
      );
    });

    test('설치 id 전에 토큰으로 등록한 기기 id가 남아 있으면 해제합니다', () async {
      h = _Harness();
      await h.flags.writeString(registeredDeviceIdKey, value: 'device-t0');
      await h.device.ensure();
      expect(h.api.deleted, ['device-t0']);
      expect(await h.storedId(), 'device-${await h.installationId()}');
    });

    test('같은 기기 id면 해제하지 않습니다', () async {
      h = _Harness();
      await h.device.ensure();
      await h.device.register();
      expect(h.api.deleted, isEmpty);
    });

    test('updateNotification은 이 기기의 알림을 저장하고 값을 바꿉니다', () async {
      h = _Harness();
      await h.device.updateNotification(
        NotificationSetting(
          status: NotificationSettingStatusEnum.enabled,
          time: '07:30',
        ),
      );
      expect(h.current?.notification.time, '07:30');
      expect(h.api.registered, hasLength(1));
    });

    test('forget 전에 시작한 등록의 응답은 이 기기 값으로 남지 않습니다', () async {
      h = _Harness();
      h.api.registerGate = Completer<void>();
      final pending = h.device.ensure();
      await h.api.registerStarted.future;
      h.device.forget();
      h.api.registerGate!.complete();
      await pending;
      expect(h.current, isNull);
    });
  });

  group('DeviceRegistrar', () {
    test('토큰이 바뀌면 같은 설치 id로 새 토큰을 등록합니다(같은 기기)', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      await h.device.ensure();
      h.push.refresh('t2');
      await h.settle();
      expect(
        [for (final input in h.api.registered) input.fcmToken],
        ['t1', 't2'],
      );
      expect(
        h.api.registered.map((input) => input.installationId).toSet(),
        hasLength(1),
      );
      expect(h.api.deleted, isEmpty);
    });

    test('이번 실행에서 등록하기 전이면 토큰이 바뀌어도 등록하지 않습니다', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      h.push.refresh('t2');
      await h.settle();
      expect(h.api.registered, isEmpty);
    });

    test('ready가 아니면 토큰이 바뀌어도 등록하지 않습니다', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      await h.device.ensure();
      await h.enter(EntryState.consentRequired);
      h.push.refresh('t2');
      await h.settle();
      expect(h.api.registered, hasLength(1));
    });

    test(
      'releaseForSignOut는 deleteDevice 없이 이번 실행의 등록을 잊습니다(AQ4-A2)',
      () async {
        h = _Harness()..start();
        await h.enter(EntryState.ready);
        await h.device.ensure();
        await h.registrar.releaseForSignOut();
        expect(h.current, isNull);
        expect(h.api.deleted, isEmpty);
      },
    );

    test('해제 뒤 진입이 아직 ready여도 토큰이 바뀌면 다시 등록하지 않습니다', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      await h.device.ensure();
      await h.registrar.releaseForSignOut();
      h.push.refresh('t2');
      await h.settle();
      expect(h.api.registered, hasLength(1));
    });

    test('예상 밖 오류는 요약만 보고하고 던지지 않습니다', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      await h.device.ensure();
      h.api.failRegister = () => throw StateError('플러그인 오류');
      h.push.refresh('t2');
      await h.settle();
      expect(h.reporter.errors.single.errorType, 'StateError');
    });

    test('오프라인 실패는 보고하지 않습니다', () async {
      h = _Harness()..start();
      await h.enter(EntryState.ready);
      await h.device.ensure();
      h.api.failRegister = () => throw _offline();
      h.push.refresh('t2');
      await h.settle();
      expect(h.reporter.errors, isEmpty);
    });
  });

  test('어떤 로그아웃이든(signedOut 이벤트) 등록을 잊고 저장 id와 FCM 토큰을 지웁니다', () async {
    h = _Harness()..start();
    await h.enter(EntryState.ready);
    await h.device.ensure();
    final tokens = h.container.read(tokenStoreProvider);
    await tokens.save(
      TokenPair(
        accessToken: 'a',
        accessTokenExpiresAt: DateTime.utc(2030),
        refreshToken: 'r',
        refreshTokenExpiresAt: DateTime.utc(2031),
      ),
    );
    h.container.read(signOutCleanerProvider);
    await tokens.signOut();
    await pumpEventQueue();
    expect(h.current, isNull);
    expect(await h.storedId(), isNull);
    expect(h.push.deletes, 1);
    expect(h.api.deleted, isEmpty);

    // 다음 계정은 같은 설치 id, 새 토큰으로 다시 등록합니다.
    await h.enter(EntryState.signedOut);
    await h.enter(EntryState.ready);
    await h.device.ensure();
    expect(
      [for (final input in h.api.registered) input.fcmToken],
      ['t1', 'renewed-1'],
    );
  });
}
