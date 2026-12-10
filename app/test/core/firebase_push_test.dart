import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/firebase_push.dart';
import 'package:myungli_diary/core/platform/push.dart';

final class _FakeMessagingApi implements MessagingApi {
  new({this.initialData});

  final Map<String, Object?>? initialData;
  final refreshes = StreamController<String>.broadcast();
  final openedData = StreamController<Map<String, Object?>>.broadcast();

  @override
  Future<bool> requestPermission() async => true;

  @override
  Future<PushPermission> permission() async => PushPermission.granted;

  @override
  Future<String?> getToken() async => 'fcm-token';

  /// [deleteToken]을 부른 횟수.
  int deletes = 0;

  @override
  Future<void> deleteToken() async => deletes++;

  @override
  Stream<String> get onTokenRefresh => refreshes.stream;

  @override
  Stream<Map<String, Object?>> get onMessageOpenedApp => openedData.stream;

  @override
  Future<Map<String, Object?>?> getInitialMessageData() async => initialData;
}

/// 모든 호출이 실패합니다. getter는 Firebase 초기화 전처럼 동기로 던집니다.
final class _ThrowingMessagingApi implements MessagingApi {
  @override
  Future<bool> requestPermission() => Future.error(StateError('실패'));

  @override
  Future<PushPermission> permission() => throw StateError('초기화 전');

  @override
  Future<String?> getToken() => Future.error(StateError('실패'));

  @override
  Future<void> deleteToken() => Future.error(StateError('실패'));

  @override
  Stream<String> get onTokenRefresh => throw StateError('초기화 전');

  @override
  Stream<Map<String, Object?>> get onMessageOpenedApp =>
      throw StateError('초기화 전');

  @override
  Future<Map<String, Object?>?> getInitialMessageData() =>
      throw StateError('초기화 전');
}

FirebasePushMessaging _push(MessagingApi api, {CrashReporter? reporter}) =>
    FirebasePushMessaging(api: api, reporter: reporter ?? FakeCrashReporter());

void main() {
  group('pushOpenFromData', () {
    test('kind morning이면 today', () {
      expect(
        pushOpenFromData({'kind': 'morning', 'date': '2026-10-28'})?.screenId,
        ScreenIds.today,
      );
    });

    test('모르는 kind와 빈 data는 null', () {
      expect(pushOpenFromData({'kind': 'evening'}), isNull);
      expect(pushOpenFromData({}), isNull);
    });
  });

  group('FirebasePushMessaging', () {
    test('토큰을 그대로 돌려줍니다', () async {
      expect(await _push(_FakeMessagingApi()).token(), 'fcm-token');
    });

    test('getToken이 던지면 null', () async {
      expect(await _push(_ThrowingMessagingApi()).token(), isNull);
    });

    test('deleteToken은 SDK를 부르고, 실패해도 던지지 않음(#1254 app-Q1-4)', () async {
      final api = _FakeMessagingApi();
      await _push(api).deleteToken();
      expect(api.deletes, 1);
      await expectLater(
        _push(_ThrowingMessagingApi()).deleteToken(),
        completes,
      );
    });

    test('permission은 SDK 값, 실패하면 미정', () async {
      expect(
        await _push(_FakeMessagingApi()).permission(),
        PushPermission.granted,
      );
      expect(
        await _push(_ThrowingMessagingApi()).permission(),
        PushPermission.notDetermined,
      );
    });

    test('requestPermission이 실패하면 false', () async {
      expect(await _push(_ThrowingMessagingApi()).requestPermission(), isFalse);
    });

    test('opens는 morning만 흘립니다', () async {
      final api = _FakeMessagingApi();
      final opens = <String>[];
      final subscription = _push(api).opens
          .listen((open) => opens.add(open.screenId));
      api.openedData
        ..add({'kind': 'evening'})
        ..add({'kind': 'morning'});
      await pumpEventQueue();
      await subscription.cancel();
      expect(opens, [ScreenIds.today]);
    });

    test('tokenRefreshes는 새 토큰을 흘립니다', () async {
      final api = _FakeMessagingApi();
      final tokens = <String>[];
      final subscription = _push(api).tokenRefreshes.listen(tokens.add);
      api.refreshes.add('next-token');
      await pumpEventQueue();
      await subscription.cancel();
      expect(tokens, ['next-token']);
    });

    test('initialOpen은 처음 메시지의 data로', () async {
      final push = _push(_FakeMessagingApi(initialData: {'kind': 'morning'}));
      expect((await push.initialOpen())?.screenId, ScreenIds.today);
      expect(await _push(_FakeMessagingApi()).initialOpen(), isNull);
    });

    test('SDK getter가 동기로 던져도 opens·tokenRefreshes는 빈 스트림, '
        'initialOpen은 null', () async {
      final push = _push(_ThrowingMessagingApi());
      expect(await push.opens.toList(), isEmpty);
      expect(await push.tokenRefreshes.toList(), isEmpty);
      expect(await push.initialOpen(), isNull);
    });

    test('삼킨 예외는 요약만 crash 기록에 남깁니다(D64 ②, #1625)', () async {
      final reporter = FakeCrashReporter();
      final push = _push(_ThrowingMessagingApi(), reporter: reporter);
      await push.requestPermission();
      await push.permission();
      await push.token();
      await push.deleteToken();
      await push.initialOpen();
      await push.opens.toList();
      await push.tokenRefreshes.toList();
      expect(reporter.errors.map((summary) => summary.errorType), [
        for (var i = 0; i < 7; i++) 'StateError',
      ]);
    });

    test('스트림 중간 오류도 요약을 남기고 흐름은 이어집니다', () async {
      final reporter = FakeCrashReporter();
      final api = _FakeMessagingApi();
      final tokens = <String>[];
      final subscription = _push(
        api,
        reporter: reporter,
      ).tokenRefreshes.listen(tokens.add);
      api.refreshes
        ..addError(StateError('실패'))
        ..add('next-token');
      await pumpEventQueue();
      await subscription.cancel();
      expect(tokens, ['next-token']);
      expect(reporter.errors.single.errorType, 'StateError');
    });

    test('정상 호출은 아무것도 기록하지 않습니다', () async {
      final reporter = FakeCrashReporter();
      final push = _push(_FakeMessagingApi(), reporter: reporter);
      await push.requestPermission();
      await push.permission();
      await push.token();
      expect(reporter.errors, isEmpty);
    });
  });
}
