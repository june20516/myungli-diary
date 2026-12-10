import 'package:flutter/foundation.dart';
import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/api/gen/model/me.dart';
import 'package:pub_semver/pub_semver.dart';

/// 앱을 열었을 때 보낼 갈래.
enum EntryState {
  /// 업데이트가 필요합니다. 사유는 [forceUpdateReasonOf]입니다.
  forceUpdate,

  /// 로그아웃 상태입니다.
  signedOut,

  /// 필수 약관에 동의하지 않았습니다.
  consentRequired,

  /// 사주 프로필이 없습니다.
  profileRequired,

  /// 이 기기의 알림 설정이 정해지지 않았습니다(새 계정, 재설치, 새 기기, 다른 계정이 쓰던
  /// 기기, D157 ②). notify-ask로 보냅니다.
  notifyAskRequired,

  /// 이번 실행에서 광고 동의를 아직 확인하지 않았습니다. 화면 없이 SDK를 부른 뒤 다시
  /// 계산합니다(실행마다 확인, D157 ①).
  adConsentRequired,

  /// 모두 갖췄습니다.
  ready,
}

/// 진입 갈래를 판정합니다. 순서는 IA spec §3입니다.
///
/// 업데이트 강제 > 로그아웃 > (모르는 필수 약관이면 업데이트 강제) > 약관 미동의 >
/// 프로필 없음 > 이 기기 알림 미정 > 이번 실행의 광고 동의 전 > 완료. 이 기기 알림 미정
/// ([deviceNotificationUndecided])은 등록한 이 기기의 알림 설정이 `not_asked`인지이며,
/// 광고 동의보다 먼저 봐 IA 순서(프로필 저장 → notify-ask → ad-consent)를 지킵니다(D157 ②).
/// 동의할 문서에 이 앱이 모르는 문서가 있으면([requiresUnknownConsent]) 동의 화면에서
/// 그 문서를 그리지도 보내지도 못해 막다른 길이 되므로 업데이트를 강제합니다(A66).
EntryState computeEntry({
  required Version appVersion,
  required Version minimumVersion,
  required bool hasSession,
  required bool adConsentDone,
  required bool deviceNotificationUndecided,
  Me? me,
}) {
  if (appVersion < minimumVersion) {
    return EntryState.forceUpdate;
  }
  if (!hasSession || me == null) {
    return EntryState.signedOut;
  }
  if (me.consentRequired) {
    if (requiresUnknownConsent(me)) {
      return EntryState.forceUpdate;
    }
    return EntryState.consentRequired;
  }
  if (!me.hasProfile) {
    return EntryState.profileRequired;
  }
  if (deviceNotificationUndecided) {
    return EntryState.notifyAskRequired;
  }
  if (!adConsentDone) {
    return EntryState.adConsentRequired;
  }
  return EntryState.ready;
}

/// 동의할 문서(`requiredConsents`)에 이 앱이 모르는 문서가 있는지.
///
/// `ConsentDocument.document`는 계약의 열린 enum이라 freeze 뒤 새 문서가 올 수 있습니다(A66).
bool requiresUnknownConsent(Me me) =>
    me.requiredConsents.any((consent) => !consent.document.isKnown);

/// 업데이트가 필요한 사유(`force-update.notice.body`의 키를 고름, W45·A66).
enum ForceUpdateReason {
  /// 앱 버전이 최소 버전보다 낮습니다(`forceUpdateNoticeBody`).
  version,

  /// 이 앱 버전이 모르는 필수 동의 문서가 왔습니다(`forceUpdateNoticeBodyConsent`).
  consent,
}

/// `forceUpdate` 갈래의 사유. [me]는 그 계산이 받은 내 정보입니다.
///
/// 버전이 낮으면 진입 계산이 내 정보를 받지 않으므로([computeEntry]가 버전을 먼저 봄),
/// 내 정보에 모르는 필수 동의 문서가 있을 때만 [ForceUpdateReason.consent]입니다.
ForceUpdateReason forceUpdateReasonOf(Me? me) =>
    me != null && me.consentRequired && requiresUnknownConsent(me)
    ? ForceUpdateReason.consent
    : ForceUpdateReason.version;

/// 진입 갈래와 그때 받은 내 정보·앱 설정. 로그아웃이면 [me]가 null입니다.
@immutable
final class EntrySnapshot {
  /// 갈래와 내 정보, 그 계산이 받은 앱 설정([config])을 묶습니다.
  const new(this.entry, this.me, {this.config});

  /// 진입 갈래.
  final EntryState entry;

  /// 내 정보.
  final Me? me;

  /// 이 계산이 받은 `getAppConfig` 응답. 받기 전에 끝난 계산(대역·테스트)이면 null입니다.
  ///
  /// 법적 문서 주소(`AppConfig.legal`, D80)를 다시 부르지 않고 쓰는 출처입니다.
  final AppConfig? config;
}

/// [platform]에 맞는 최소 앱 버전 문자열.
///
/// 앱은 iOS·Android 전용이므로 android가 아니면 iOS 값을 씁니다.
String minimumVersionFor(AppConfig config, TargetPlatform platform) =>
    platform == TargetPlatform.android
    ? config.minimumVersion.android
    : config.minimumVersion.ios;

/// 버전 문자열을 해석합니다. 빌드 번호(`+2`)는 떼고 비교합니다.
///
/// 해석할 수 없으면 [FormatException]입니다.
Version parseAppVersion(String raw) {
  final core = raw.split('+').first;
  try {
    return Version.parse(core);
  } on FormatException catch (e) {
    throw FormatException('앱 버전을 해석할 수 없습니다: "$raw"', e.source);
  }
}
