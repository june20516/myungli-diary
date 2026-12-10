import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart'
    show expect, isEmpty, isNotNull, isTrue;
import 'package:myungli_diary/app/entry/notification_permission_sync.dart';
import 'package:myungli_diary/app/firebase_setup.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/firebase_push.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:myungli_diary/features/profile/application/profile_providers.dart';
import 'package:patrol/patrol.dart';

import 'support/e2e_app.dart';

/// OS 알림 권한은 실제 SDK로 묻고 읽습니다. 토큰은 FCM과 APNs(시뮬레이터에 없음)에 기대지 않게
/// 고정 값이라, 허락 뒤 저장된 기기 id로 등록을 봅니다.
final class _OsPermissionPush implements PushMessaging {
  new(this._real);

  final FirebasePushMessaging _real;

  @override
  Future<bool> requestPermission() => _real.requestPermission();

  @override
  Future<PushPermission> permission() => _real.permission();

  @override
  Future<String?> token() async => 'e2e-push-token';

  @override
  Stream<String> get tokenRefreshes => const Stream.empty();

  @override
  Future<void> deleteToken() async {}

  @override
  Stream<PushOpen> get opens => const Stream.empty();

  @override
  Future<PushOpen?> initialOpen() async => null;
}

void main() {
  patrolTest(
    '재설치 로그인(server 알림 켬, OS 권한 미정): OS 권한 창이 뜨고 허락하면 기기 등록(#1625)',
    // OS 권한 창은 설치본마다 한 번만 뜹니다. 새로 설치한 앱에서 돌립니다(Android는 테스트마다
    // 앱 데이터를 지움). staging은 이 시나리오(알림을 켠 회원)가 없어 fake 모드에서만 돕니다.
    skip: e2eMode == E2eMode.staging,
    ($) async {
      await firebaseInitializeApp(
        firebaseOptionsFor(FirebaseEnv.staging, defaultTargetPlatform),
      );
      final reporter = FakeCrashReporter();
      final container = await launchApp(
        $,
        flow: 'notify-permission',
        scenario: 'member-notify-on',
        overrides: [
          pushMessagingProvider.overrideWithValue(
            _OsPermissionPush(FirebasePushMessaging(reporter: reporter)),
          ),
        ],
      );

      expect(
        await $.platform.mobile.isPermissionDialogVisible(
          timeout: const Duration(seconds: 20),
        ),
        isTrue,
        reason: '알림을 켠 계정이 재설치 뒤 들어오면 OS 권한 창이 떠야 합니다.',
      );
      await $.platform.mobile.grantPermissionWhenInUse();
      await expectScreen($, ScreenIds.today);
      await container.read(notificationPermissionSyncProvider).idle;
      await $.pumpAndSettle();

      final push = container.read(pushMessagingProvider);
      expect(await push.permission(), PushPermission.granted);
      // 허락 뒤 기기를 등록했고(저장된 기기 id), 알림 설정은 그대로입니다(끄는 저장 없음).
      expect(
        await container
            .read(deviceFlagsStoreProvider)
            .readString(registeredDeviceIdKey),
        isNotNull,
      );
      final profile = await container.read(profileRepositoryProvider).cached();
      expect(
        profile?.notification.status,
        NotificationSettingStatusEnum.enabled,
      );
      expect(reporter.errors, isEmpty);
    },
  );
}
