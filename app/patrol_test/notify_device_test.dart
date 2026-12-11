import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart'
    show expect, find, findsOneWidget, isEmpty, isNot, isTrue;
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/app/firebase_setup.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/firebase/firebase_env.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/firebase_push.dart';
import 'package:myungli_diary/core/platform/notification_settings.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/design/components/action/primary_button.dart';
import 'package:myungli_diary/design/components/action/settings_row.dart';
import 'package:myungli_diary/features/me/presentation/settings_screen.dart';
import 'package:myungli_diary/features/me/presentation/settings_sheets.dart';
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
  patrolTest(
    '설정에서 알림을 켜다 OS 권한을 거절하면 거절 안내와 설정 열기, 돌아와도 그대로입니다',
    // 처음 권한 창이 떠야 하므로 새로 설치한 앱에서 돌립니다. 대역 시나리오라 fake 모드만.
    // iOS는 같은 실행의 시험 사이에 권한을 지우지 않아, 이 시험이 거절한 창을 위 허락 시험이
    // 다시 볼 수 없습니다. 그래서 시험마다 앱 데이터를 지우는 Android에서만 돌립니다(iOS 설정
    // 열기 채널은 PR 확인에서 이 시험만 따로 돌려 봄).
    skip:
        e2eMode == E2eMode.staging ||
        defaultTargetPlatform == TargetPlatform.iOS,
    ($) async {
      covers(const Covers(decisions: ['D157']));
      await firebaseInitializeApp(
        firebaseOptionsFor(FirebaseEnv.staging, defaultTargetPlatform),
      );
      final reporter = FakeCrashReporter();
      final container = await launchApp(
        $,
        flow: 'notify-settings-denied',
        scenario: 'member',
        overrides: [
          pushMessagingProvider.overrideWithValue(
            _OsPermissionPush(FirebasePushMessaging(reporter: reporter)),
          ),
          // 기기 설정 열기는 실제 네이티브 채널로 엽니다(D157 ⑥).
          notificationSettingsOpenerProvider.overrideWithValue(
            const ChannelNotificationSettingsOpener(),
          ),
        ],
      );
      await expectScreen($, ScreenIds.today);
      await openSettings($);
      await $(find.byKey(SettingsScreen.notifyRowKey)).tap();
      await $(
        find.descendant(
          of: find.byKey(NotifyTimeSheet.sheetKey),
          matching: find.byKey(SettingsRow.toggleKey),
        ),
      ).tap();
      await $(find.byKey(NotifyTimeSheet.saveKey)).tap();
      expect(
        await waitForPermissionDialog($),
        isTrue,
        reason: '켜고 저장하면 OS 권한 창이 떠야 합니다.',
      );
      await denyPermissionWithin($);

      final deniedCta = find.bySemanticsIdentifier(
        SlotIds.settingsNotifyDeniedCta,
      );
      await $(deniedCta).waitUntilVisible();
      // 배너는 appear.seep으로 나타나므로 다 나타날 때까지 기다립니다.
      await $(find.bySemanticsIdentifier(SlotIds.settingsNotifyDeniedBody))
          .waitUntilVisible();
      expect(
        container.read(thisDeviceProvider)?.notification.status,
        isNot(NotificationSettingStatusEnum.enabled),
      );

      // 설정 열기는 기기 설정 앱으로 나갑니다. 허용하지 않고 돌아오면 모습이 그대로입니다.
      await $(deniedCta).tap();
      // 앱이 뒤로 간 동안은 프레임이 나오지 않아 pump가 끝나지 않으므로 실제 시간으로 기다립니다.
      await Future<void>.delayed(const Duration(seconds: 2));
      await $.platform.mobile.openApp();
      await $(deniedCta).waitUntilVisible();
      expect(find.byKey(NotifyTimeSheet.sheetKey), findsOneWidget);
      expect(reporter.errors, isEmpty);
    },
  );
}
