import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/device_registrar.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/profile_patch.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/features/profile/application/profile_providers.dart';
import 'package:myungli_diary/features/profile/application/timezone_sync.dart';

/// server 알림 설정과 이 기기의 OS 알림 권한을 맞춥니다(#1625).
///
/// notify-ask는 이 기기에서 새 계정을 만들 때만 나오므로(A17), 알림을 켠 계정이 앱을 지우고
/// 다시 설치해 로그인하면 OS 권한을 묻는 곳이 없습니다. 그래서 진입이 `ready`가 될 때마다
/// OS 권한이 허락이 아니면 프로필의 알림 설정을 보고 아래처럼 맞춥니다.
///
/// * server `enabled`, OS 미정: 알림을 이미 켠 계정이므로 OS 권한을 바로 묻습니다. 허락하면
///   기기를 등록하고([DeviceRegistrar.sync]), 거절하면 `disabled`로 저장합니다.
/// * server `enabled`, OS 거절: `disabled`로 저장해 화면과 실제 상태를 맞춥니다.
/// * 그 밖(OS 허락, server `not_asked`·`disabled`): 아무것도 하지 않습니다.
///
/// 실패는 던지지 않고 예상 밖 오류만 요약 보고합니다(D64). 다음 `ready` 때 다시 맞춥니다.
final class NotificationPermissionSync {
  /// [_ref]로 저장소와 상태를 읽습니다.
  new(this._ref);

  final Ref _ref;
  Future<void> _running = Future.value();

  /// 마지막으로 건 맞추기가 끝나면 완료됩니다.
  Future<void> get idle => _running;

  /// 지금 진입이 `ready`면 맞춥니다.
  Future<void> reconcile() => _running = _guard();

  void _onEntry(EntryState? previous, EntryState? next) {
    if (next == EntryState.ready && previous != EntryState.ready) {
      unawaited(reconcile());
    }
  }

  bool get _ready => _ref.read(entryProvider) == EntryState.ready;

  Future<void> _guard() async {
    try {
      await _reconcile();
    } on Object catch (error, stack) {
      recordUnlessAppError(_ref.read(crashReporterProvider), error, stack);
    }
  }

  Future<void> _reconcile() async {
    if (!_ready) return;
    final push = _ref.read(pushMessagingProvider);
    final permission = await push.permission();
    if (permission == PushPermission.granted) return;
    final profiles = _ref.read(profileRepositoryProvider);
    // 사본이 없으면(재설치 뒤 로그인) 시간대 동기화가 저장 응답으로 사본을 만듭니다. 진행 중인
    // 동기화를 기다려 같은 프로필을 두 번 받지 않고, 그래도 없을 때만 server에서 받습니다.
    await _ref.read(timezoneSyncProvider).syncIfChanged();
    final profile = await profiles.cached() ?? await profiles.fetch();
    if (profile.notification.status != NotificationSettingStatusEnum.enabled) {
      return;
    }
    if (permission == PushPermission.notDetermined &&
        await push.requestPermission()) {
      await _ref.read(deviceRegistrarProvider).sync();
      return;
    }
    // 묻는 사이 로그아웃했으면 다른 계정의 프로필을 바꾸지 않습니다.
    if (!_ready) return;
    await profiles.update(
      ProfilePatch(
        notification: NotificationSetting(
          status: NotificationSettingStatusEnum.disabled,
        ),
      ),
    );
  }
}

/// 진입이 `ready`가 될 때 [NotificationPermissionSync.reconcile]을 돌립니다. 앱 루트가
/// 붙들어 둡니다.
final notificationPermissionSyncProvider = Provider<NotificationPermissionSync>(
  (ref) {
    final sync = NotificationPermissionSync(ref);
    ref.listen<EntryState?>(
      entryProvider,
      sync._onEntry,
      fireImmediately: true,
    );
    return sync;
  },
);
