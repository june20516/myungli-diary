import 'dart:async';

import 'package:google_mobile_ads/google_mobile_ads.dart' as gma;
import 'package:myungli_diary/core/platform/ad_consent.dart';
import 'package:myungli_diary/core/platform/app_activity.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/tracking_authorization.dart';

/// UMP 호출 단계.
enum UmpStage {
  /// 동의 정보 받기(`requestConsentInfoUpdate`).
  update,

  /// 동의 창 불러와 띄우기(`loadAndShowConsentFormIfRequired`).
  form,
}

/// UMP 실패. crash 요약에는 단계와 SDK 오류 코드만 남깁니다(D64 ②, D157 ①).
final class UmpFailure implements Exception {
  /// [stage]에서 [code]로 실패했습니다.
  const new(this.stage, this.code);

  /// 실패한 단계.
  final UmpStage stage;

  /// SDK 오류 코드, 시간 한계를 넘었으면 `timeout`.
  final String code;

  @override
  String toString() => 'UmpFailure(${stage.name}, $code)';
}

/// UMP(Google User Messaging Platform) 경계. SDK 호출을 옮기기만 하고 분기는
/// [UmpAdConsent]에 둡니다.
abstract interface class UmpApi {
  /// 동의 정보를 새로 받습니다. 실패하면 [UmpFailure]를 던집니다.
  Future<void> requestUpdate();

  /// 정보를 받은 뒤 동의 창이 뜰지(동의 상태가 `required`). SDK는 이때만 창을 띄웁니다.
  Future<bool> formRequired();

  /// 동의가 필요하면 동의 창을 띄우고 닫힐 때 끝납니다. 창 오류는 [UmpFailure]를 던집니다.
  Future<void> showFormIfRequired();

  /// 이 기기에 동의가 필요 없는지(동의 대상 지역 밖).
  Future<bool> consentNotRequired();
}

/// 실제 UMP SDK를 부르는 경계(기본값).
final class SdkUmpApi implements UmpApi {
  /// 경계를 만듭니다.
  const new();

  @override
  Future<void> requestUpdate() {
    final done = Completer<void>();
    gma.ConsentInformation.instance.requestConsentInfoUpdate(
      gma.ConsentRequestParameters(),
      done.complete,
      (error) =>
          done.completeError(UmpFailure(UmpStage.update, '${error.errorCode}')),
    );
    return done.future;
  }

  @override
  Future<void> showFormIfRequired() {
    final done = Completer<void>();
    unawaited(
      gma.ConsentForm.loadAndShowConsentFormIfRequired((error) {
        if (error == null) {
          done.complete();
        } else {
          done.completeError(UmpFailure(UmpStage.form, '${error.errorCode}'));
        }
      }),
    );
    return done.future;
  }

  @override
  Future<bool> formRequired() async =>
      await gma.ConsentInformation.instance.getConsentStatus() ==
      gma.ConsentStatus.required;

  @override
  Future<bool> consentNotRequired() async =>
      await gma.ConsentInformation.instance.getConsentStatus() ==
      gma.ConsentStatus.notRequired;
}

/// 광고 동의의 실제 구현(UMP, D53 ④, #686, D157 ①).
///
/// 앱 실행마다 동의 정보를 새로 받고, 이 기기가 정할 것이 남았으면 SDK가 동의 창을 띄웁니다.
/// 정보 받기는 시간 한계(기본 [defaultUpdateTimeLimit]) 안에 끝나지 않으면 기다리지 않고,
/// 실패나 한계 초과, 창 오류는 crash 요약(단계와 SDK 코드)만 남기고 비맞춤으로 끝냅니다.
/// launch를 막지 않습니다. 창은 사람이 답하는 동안이라 한계를 두지 않습니다.
///
/// iOS는 동의 창이 IDFA 안내 다음에 ATT를 묻고(결정 A101), ATT 창은 앱이 active일 때만
/// 뜨므로 창을 부르기 전에 active를 기다립니다(AQ4-A1). ATT를 허용했을 때만 맞춤입니다.
/// 광고 요청에 쓰는 동의 값은 SDK가 직접 읽고, 결과는 기록용입니다: 동의 대상 지역 밖이면
/// 맞춤이고, 사용자가 고른 지역은 고른 값을 알 수 없어 비맞춤으로 봅니다.
final class UmpAdConsent implements AdConsent {
  /// adapter를 만듭니다.
  const new({
    required this.isIOS,
    required this.reporter,
    this.api = const SdkUmpApi(),
    this.tracking = const ChannelTrackingAuthorization(),
    this.activity = const BindingAppActivity(),
    this.updateTimeLimit = defaultUpdateTimeLimit,
  });

  /// 정보 받기를 기다리는 기본 시간 한계(AQ4-A1).
  static const defaultUpdateTimeLimit = Duration(seconds: 5);

  /// 정보 받기를 기다리는 시간 한계.
  final Duration updateTimeLimit;

  /// iOS인지.
  final bool isIOS;

  /// 실패 요약을 남길 곳.
  final CrashReporter reporter;

  /// UMP 경계.
  final UmpApi api;

  /// iOS ATT 상태 경계. Android에서는 부르지 않습니다.
  final TrackingAuthorization tracking;

  /// 앱 active 경계. iOS에서만 기다립니다.
  final AppActivity activity;

  @override
  Future<AdConsentResult> gather({
    Future<void> Function()? beforeWindow,
  }) async {
    try {
      await api.requestUpdate().timeout(
        updateTimeLimit,
        onTimeout: () => throw const UmpFailure(UmpStage.update, 'timeout'),
      );
      if (isIOS) {
        await activity.untilActive();
      }
      // `loadAndShowConsentFormIfRequired`는 상태가 required일 때만 창을 띄웁니다(UMP 문서).
      if (await api.formRequired()) await beforeWindow?.call();
      await api.showFormIfRequired();
      if (!await api.consentNotRequired()) {
        return AdConsentResult.nonPersonalized;
      }
      if (isIOS && !await tracking.isAuthorized()) {
        return AdConsentResult.nonPersonalized;
      }
      return AdConsentResult.personalized;
    } on Object catch (error, stack) {
      reporter.record(CrashSummary.from(error), stack);
      return AdConsentResult.nonPersonalized;
    }
  }
}
