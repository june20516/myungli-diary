import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/app/entry/notification_permission_sync.dart';
import 'package:myungli_diary/core/api/fake/fake_server.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';

import '../support/app_harness.dart';
import '../support/onboarding_steps.dart';

FakeServerInterceptor _fake(ProviderContainer container) =>
    container.read(fakeServerInterceptorProvider)! as FakeServerInterceptor;

Map<String, Object?> _bodyOf(Object? data) =>
    (data is String ? jsonDecode(data) : data)! as Map<String, Object?>;

/// 알림 설정을 바꾼 `updateProfile` 본문. 기기 시간대 동기화 요청은 거릅니다.
List<Map<String, Object?>> _notificationBodies(FakeServerInterceptor fake) => [
  for (final body in fake.requestBodiesOf('updateProfile'))
    if (_bodyOf(body).containsKey('notification')) _bodyOf(body),
];

/// 알림을 켠 기존 계정(`member-notify-on`)이 앱을 지우고 다시 설치해 로그인한 기기로 엽니다.
/// 재설치로 OS 알림 권한은 [permission]이고, 물으면 [grants]대로 답합니다.
Future<({ProviderContainer container, FakePushMessaging push})>
_openReinstalled(
  WidgetTester tester, {
  PushPermission permission = PushPermission.notDetermined,
  bool grants = true,
}) async {
  final push = FakePushMessaging(
    permissionGranted: grants,
    initialPermission: permission,
  );
  final container = await pumpApp(
    tester,
    scenario: 'member-notify-on',
    overrides: [pushMessagingProvider.overrideWithValue(push)],
  );
  await pumpUntilScreen(tester, ScreenIds.today);
  await tester.runAsync(
    () => container.read(notificationPermissionSyncProvider).idle,
  );
  await settleWithIo(tester);
  return (container: container, push: push);
}

void main() {
  testWidgets('재설치 로그인(server 켬, OS 미정): 권한을 묻고 허락하면 기기 등록(#1625)', (
    tester,
  ) async {
    final (:container, :push) = await _openReinstalled(tester);
    final fake = _fake(container);
    expect(push.permissionRequests, 1);
    expect(fake.callCountOf('registerDevice'), 1);
    expect(_notificationBodies(fake), isEmpty);
  });

  testWidgets('재설치 로그인(server 켬, OS 미정): 거절하면 알림을 끔(#1625)', (tester) async {
    final (:container, :push) = await _openReinstalled(tester, grants: false);
    final fake = _fake(container);
    expect(push.permissionRequests, 1);
    expect(fake.callCountOf('registerDevice'), 0);
    expect(_notificationBodies(fake), [
      {
        'notification': {'status': 'disabled'},
      },
    ]);
  });

  testWidgets('server 켬, OS에서 이미 거절: 묻지 않고 알림을 끔(#1625)', (tester) async {
    final (:container, :push) = await _openReinstalled(
      tester,
      permission: PushPermission.denied,
    );
    final fake = _fake(container);
    expect(push.permissionRequests, 0);
    expect(fake.callCountOf('registerDevice'), 0);
    expect(_notificationBodies(fake), [
      {
        'notification': {'status': 'disabled'},
      },
    ]);
  });

  testWidgets('OS 허락 기기: 묻지 않고 등록만', (tester) async {
    final (:container, :push) = await _openReinstalled(
      tester,
      permission: PushPermission.granted,
    );
    final fake = _fake(container);
    expect(push.permissionRequests, 0);
    expect(fake.callCountOf('registerDevice'), 1);
    expect(_notificationBodies(fake), isEmpty);
  });
}
