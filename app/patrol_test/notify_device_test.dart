import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart'
    show expect, find, isEmpty, isTrue;
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/app/firebase_setup.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/firebase_push.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/design/components/action/primary_button.dart';
import 'package:myungli_diary/testing/covers.dart';
import 'package:patrol/patrol.dart';

import 'support/e2e_app.dart';
import 'support/permission_dialog.dart';

/// OS 알림 권한은 실제 SDK로 묻고 읽습니다. 토큰은 FCM과 APNs(시뮬레이터에 없음)에 기대지 않게
/// 고정 값이라, 허락 뒤 이 기기의 알림 값으로 등록과 저장을 봅니다.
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
    '재설치 로그인(이 기기 알림 미정): notify-ask에서 허락하면 OS 권한 창 뒤 이 기기 알림이 켜집니다',
    // OS 권한 창은 설치본마다 한 번만 뜹니다. 새로 설치한 앱에서 돌립니다(Android는 테스트마다
    // 앱 데이터를 지움). staging은 이 시나리오(재설치한 회원)가 없어 fake 모드에서만 돕니다.
    skip: e2eMode == E2eMode.staging,
    ($) async {
      covers(
        const Covers(
          exits: ['launch>notify-ask', 'notify-ask>today'],
          decisions: ['D157'],
        ),
      );
      await firebaseInitializeApp(
        firebaseOptionsFor(FirebaseEnv.staging, defaultTargetPlatform),
      );
      final reporter = FakeCrashReporter();
      final container = await launchApp(
        $,
        flow: 'notify-device',
        scenario: 'member-new-device',
        overrides: [
          pushMessagingProvider.overrideWithValue(
            _OsPermissionPush(FirebasePushMessaging(reporter: reporter)),
          ),
        ],
      );

      // 계정에 프로필이 있어도 이 기기의 알림은 정하지 않았으므로 notify-ask로 갑니다(D157 ②).
      await expectScreen($, ScreenIds.notifyAsk);
      await $(
        find.byWidgetPredicate(
          (widget) =>
              widget is PrimaryButton &&
              widget.identifier == SlotIds.notifyAskCtaAllow,
        ),
      ).tap();
      expect(
        await waitForPermissionDialog($),
        isTrue,
        reason: '허락을 누르면 OS 권한 창이 떠야 합니다.',
      );
      await grantPermissionWhenInUseWithin($);
      await expectScreen($, ScreenIds.today);

      final push = container.read(pushMessagingProvider);
      expect(await push.permission(), PushPermission.granted);
      // 토큰과 함께 다시 등록했고 이 기기 알림이 켜졌습니다.
      expect(
        container.read(thisDeviceProvider)?.notification.status,
        NotificationSettingStatusEnum.enabled,
      );
      expect(reporter.errors, isEmpty);
    },
  );
}
