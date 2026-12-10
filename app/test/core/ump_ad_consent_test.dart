import 'dart:async';

import 'package:fake_async/fake_async.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:myungli_diary/core/platform/ad_consent.dart';
import 'package:myungli_diary/core/platform/app_activity.dart';
import 'package:myungli_diary/core/platform/fakes.dart';
import 'package:myungli_diary/core/platform/tracking_authorization.dart';
import 'package:myungli_diary/core/platform/ump_ad_consent.dart';

/// UMP 경계 대역.
class _Api implements UmpApi {
  final List<String> calls = [];
  bool updateFails = false;
  bool formFails = false;
  bool notRequired = true;
  bool required = false;

  /// 있으면 정보 받기가 이것이 끝날 때까지 멈춥니다(늦은 응답).
  Completer<void>? updateGate;

  @override
  Future<void> requestUpdate() async {
    calls.add('update');
    await updateGate?.future;
    if (updateFails) throw const UmpFailure(UmpStage.update, '2');
  }

  @override
  Future<void> showFormIfRequired() async {
    calls.add('form');
    if (formFails) throw const UmpFailure(UmpStage.form, '7');
  }

  @override
  Future<bool> formRequired() async => required;

  @override
  Future<bool> consentNotRequired() async => notRequired;
}

/// ATT 상태 대역.
class _Tracking implements TrackingAuthorization {
  bool authorized = true;
  bool fails = false;

  @override
  Future<bool> isAuthorized() async {
    if (fails) throw StateError('tracking');
    return authorized;
  }
}

/// 앱 활성 대역. [activate]를 부르기 전까지 기다립니다.
class _Activity implements AppActivity {
  final _active = Completer<void>();
  int waits = 0;

  void activate() => _active.complete();

  @override
  Future<void> untilActive() {
    waits++;
    return _active.future;
  }
}

void main() {
  late _Api api;
  late _Tracking tracking;
  late FakeCrashReporter reporter;

  setUp(() {
    api = _Api();
    tracking = _Tracking();
    reporter = FakeCrashReporter();
  });

  UmpAdConsent consent({required bool isIOS, AppActivity? activity}) =>
      UmpAdConsent(
        isIOS: isIOS,
        api: api,
        tracking: tracking,
        reporter: reporter,
        activity: activity ?? const AlwaysActive(),
      );

  test('동의 정보를 받고 필요하면 동의 창을 띄웁니다(UMP 먼저)', () async {
    await consent(isIOS: false).gather();
    expect(api.calls, ['update', 'form']);
  });

  test(
    '창이 뜰 때(동의 상태 required)만 창을 부르기 직전에 beforeWindow를 부르고 기다립니다(D157 ⑦)',
    () async {
      final events = <String>[];
      api.required = true;
      final cleared = Completer<void>();
      final gathering = consent(isIOS: false).gather(
        beforeWindow: () {
          events.add('before:${api.calls.join(',')}');
          return cleared.future;
        },
      );
      await pumpEventQueue();
      // 정보 받기 뒤, 창을 부르기 전에 멈춰 있습니다.
      expect(events, ['before:update']);
      expect(api.calls, ['update']);

      cleared.complete();
      await gathering;
      expect(api.calls, ['update', 'form']);

      events.clear();
      api
        ..calls.clear()
        ..required = false;
      await consent(isIOS: false)
          .gather(beforeWindow: () async => events.add('before'));
      expect(events, isEmpty);
      expect(api.calls, ['update', 'form']);
    },
  );

  test('Android에서 동의가 필요 없는 지역이면 맞춤 광고', () async {
    expect(await consent(isIOS: false).gather(), AdConsentResult.personalized);
  });

  test('동의가 필요한 지역(사용자가 고름)은 비맞춤으로 봅니다', () async {
    api.notRequired = false;
    expect(
      await consent(isIOS: false).gather(),
      AdConsentResult.nonPersonalized,
    );
  });

  test('iOS는 ATT 허용이고 동의가 필요 없는 지역이면 맞춤 광고(A101)', () async {
    expect(await consent(isIOS: true).gather(), AdConsentResult.personalized);
  });

  test('iOS에서 ATT를 허용하지 않았거나 동의가 필요한 지역이면 비맞춤', () async {
    tracking.authorized = false;
    expect(
      await consent(isIOS: true).gather(),
      AdConsentResult.nonPersonalized,
    );

    tracking.authorized = true;
    api.notRequired = false;
    expect(
      await consent(isIOS: true).gather(),
      AdConsentResult.nonPersonalized,
    );
  });

  test('iOS에서 ATT 상태를 읽지 못하면 던지지 않고 비맞춤', () async {
    tracking.fails = true;
    expect(
      await consent(isIOS: true).gather(),
      AdConsentResult.nonPersonalized,
    );
  });

  test('Android는 ATT 상태를 읽지 않습니다', () async {
    tracking.fails = true;
    expect(await consent(isIOS: false).gather(), AdConsentResult.personalized);
  });

  test('정보 받기나 창이 실패해도(메시지 없음 포함) 던지지 않고 비맞춤', () async {
    api.updateFails = true;
    expect(
      await consent(isIOS: false).gather(),
      AdConsentResult.nonPersonalized,
    );
    expect(api.calls, ['update']);

    api
      ..updateFails = false
      ..formFails = true
      ..calls.clear();
    expect(
      await consent(isIOS: false).gather(),
      AdConsentResult.nonPersonalized,
    );
  });

  test('정보 받기와 창 실패는 단계와 SDK 코드만 crash 요약에 남깁니다(D157 ①)', () async {
    api.updateFails = true;
    await consent(isIOS: false).gather();
    api
      ..updateFails = false
      ..formFails = true;
    await consent(isIOS: false).gather();
    expect(
      [for (final e in reporter.errors) '${e.errorType} ${e.code}'],
      ['UmpFailure ump.update.2', 'UmpFailure ump.form.7'],
    );
  });

  test('정보 받기가 시간 한계를 넘으면 창 없이 비맞춤으로 끝내고 요약을 남깁니다', () {
    fakeAsync((async) {
      api.updateGate = Completer<void>();
      AdConsentResult? result;
      unawaited(consent(isIOS: false).gather().then((r) => result = r));
      async.elapse(
        UmpAdConsent.defaultUpdateTimeLimit - const Duration(milliseconds: 1),
      );
      expect(result, isNull);
      async.elapse(const Duration(milliseconds: 1));
      expect(result, AdConsentResult.nonPersonalized);
      expect(api.calls, ['update']);
      expect(reporter.errors.single.code, 'ump.update.timeout');
    });
  });

  test('iOS는 앱이 active가 된 뒤에 창을 부릅니다(ATT는 active에서만 뜸)', () async {
    final activity = _Activity();
    final gathering = consent(isIOS: true, activity: activity).gather();
    await pumpEventQueue();
    expect(api.calls, ['update']);
    expect(activity.waits, 1);

    activity.activate();
    expect(await gathering, AdConsentResult.personalized);
    expect(api.calls, ['update', 'form']);
  });

  test('Android는 active를 기다리지 않습니다', () async {
    final activity = _Activity();
    await consent(isIOS: false, activity: activity).gather();
    expect(activity.waits, 0);
    expect(api.calls, ['update', 'form']);
  });
}
