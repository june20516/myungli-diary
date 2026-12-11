import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/core/api/gen/model/device.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:myungli_diary/core/storage/installation_id.dart';
import 'package:myungli_diary/features/onboarding/application/notify_ask_controller.dart';
import 'package:uuid/uuid.dart';

/// 이번 실행에서 server에 등록한 이 기기(D157 ③, AQ4-A2). 등록 전이면 null입니다.
///
/// 기기는 설치 id로 알아보고, 알림 권한이 없어도 토큰 없이 먼저 등록합니다. 응답의
/// `notification`이 이 기기의 알림 설정이라 진입 계산(notify-ask 판정), notify-ask, 설정이
/// 모두 이 값을 읽고 [updateNotification]으로 씁니다. 로그아웃하면 [forget]으로 비웁니다.
class ThisDevice extends Notifier<Device?> {
  Future<Device>? _registering;

  /// [forget]마다 늘어납니다. 잊기 전에 시작한 요청의 응답이 다음 계정에 남지 않게 합니다.
  int _generation = 0;

  @override
  Device? build() {
    _registering = null;
    _generation++;
    return null;
  }

  /// 이번 실행에서 등록한 기기. 아직이면 등록하고, 등록 중이면 그 결과를 기다립니다.
  Future<Device> ensure() async => state ?? await (_registering ?? register());

  /// 지금의 알림 권한과 토큰으로 이 기기를 (다시) 등록합니다. 권한을 받은 뒤, 토큰이 바뀐
  /// 뒤에 부릅니다. 앞선 등록이 진행 중이면 그것이 끝난 뒤 지금 값으로 다시 등록합니다(앞선
  /// 등록이 권한 전의 값을 보냈을 수 있음).
  ///
  /// [idempotencyKey]는 사용자 동작 하나마다 하나이고 재시도에 같은 값을 넘깁니다. 없으면
  /// 새로 만듭니다(같은 설치 id면 server가 같은 기기로 답함).
  Future<Device> register({String? idempotencyKey}) {
    final previous = _registering;
    final key = idempotencyKey ?? const Uuid().v4();
    final attempt = previous == null
        ? _register(key)
        : previous
              .then((_) => null, onError: (_) => null)
              .then((_) => _register(key));
    _registering = attempt;
    return attempt.whenComplete(() {
      if (identical(_registering, attempt)) _registering = null;
    });
  }

  /// 이 기기의 알림을 [setting]으로 저장합니다. 등록 전이면 먼저 등록합니다.
  Future<Device> updateNotification(NotificationSetting setting) async {
    final device = await ensure();
    final generation = _generation;
    final updated = await ref
        .read(deviceRepositoryProvider)
        .updateNotification(device.id, setting);
    if (generation == _generation) state = updated;
    return updated;
  }

  /// OS 알림 권한이 꺼져 있는데 이 기기 알림이 켬이면 끔으로 저장합니다(D157 ⑥ 보완, #1699).
  ///
  /// 실행 확인(진입 계산)과 앱 재개(기기 설정에서 끄고 돌아옴)에서 부릅니다. 이번 실행에 등록한
  /// 기기가 없으면 아무것도 하지 않습니다(등록은 진입 계산 몫이라 여기서 하지 않음). 반대로 권한이
  /// 다시 허용돼도 켜지 않습니다. 사용자가 앱에서 다시 켭니다.
  ///
  /// 실패(오프라인 등)는 던지지 않고 예상 밖 오류만 요약을 남깁니다(D64). 다음 실행이나 재개 때
  /// 다시 봅니다. 겹쳐 부르면 진행 중인 확인을 돌려줍니다.
  Future<void> disableIfPermissionOff() => _permissionCheck ??=
      _disableIfPermissionOff().whenComplete(() => _permissionCheck = null);

  Future<void>? _permissionCheck;

  Future<void> _disableIfPermissionOff() async {
    try {
      final device = state;
      if (device == null ||
          device.notification.status != NotificationSettingStatusEnum.enabled) {
        return;
      }
      final generation = _generation;
      final permission = await ref.read(pushMessagingProvider).permission();
      // 권한을 읽는 사이 로그아웃했으면 다른 계정의 기기를 바꾸지 않습니다.
      if (permission == PushPermission.granted || generation != _generation) {
        return;
      }
      final updated = await ref
          .read(deviceRepositoryProvider)
          .updateNotification(
            device.id,
            NotificationSetting(status: NotificationSettingStatusEnum.disabled),
          );
      if (generation == _generation) state = updated;
    } on Object catch (error, stack) {
      recordUnlessAppError(ref.read(crashReporterProvider), error, stack);
    }
  }

  /// 로그아웃 때 이번 실행의 등록을 잊습니다. 다음 계정은 다시 등록합니다.
  void forget() {
    _registering = null;
    _generation++;
    state = null;
  }

  Future<Device> _register(String idempotencyKey) async {
    final generation = _generation;
    final devices = ref.read(deviceRepositoryProvider);
    final flags = ref.read(deviceFlagsStoreProvider);
    final push = ref.read(pushMessagingProvider);
    final installationId = await ref.read(installationIdProvider.future);
    final token = await push.permission() == PushPermission.granted
        ? await push.token()
        : null;
    final previous = await flags.readString(registeredDeviceIdKey);
    final device = await devices.register(
      installationId: installationId,
      fcmToken: token,
      platform: devicePlatformOf(ref.read(targetPlatformProvider)),
      idempotencyKey: idempotencyKey,
    );
    if (generation == _generation) state = device;
    if (previous != null && previous != device.id) {
      // 설치 id 전의 토큰 기기 행이 남았으면 지워 같은 기기로 두 번 보내지 않습니다. 실패해도
      // 등록은 끝났으므로 요약만 남깁니다.
      try {
        await devices.delete(previous);
      } on Object catch (error, stack) {
        recordUnlessAppError(ref.read(crashReporterProvider), error, stack);
      }
    }
    return device;
  }
}

/// 이번 실행의 이 기기.
final thisDeviceProvider = NotifierProvider<ThisDevice, Device?>(
  ThisDevice.new,
);
