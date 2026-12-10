import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/device_registrar.dart';
import 'package:myungli_diary/app/entry/pending_revocations.dart';
import 'package:myungli_diary/app/entry/sign_out.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/model/birth_place.dart';
import 'package:myungli_diary/core/api/gen/model/language.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/profile_patch.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/features/profile/application/profile_providers.dart';

/// 설정에서 저장하는 값. 저장 중인 값의 줄은 비활성입니다(A59).
enum SettingsField {
  /// 이 기기의 아침 알림(`Device.notification`, D157 ③).
  notification,

  /// 앱 언어(`Profile.language`).
  language,

  /// 로그아웃.
  signOut,
}

/// 언어를 [language]로 바꾼 뒤 출생지 안내 시트를 띄울지(A60, D29).
///
/// 한국어가 아닌 언어로 바꾸고 출생지를 아직 묻지 않았을 때(`not_asked`)만입니다. 건너뛰었거나
/// (`skipped`) 이미 도시를 골랐으면 다시 묻지 않습니다.
bool offersBirthplaceNotice(Language language, BirthPlaceStatusEnum place) =>
    language != Language.ko && place == BirthPlaceStatusEnum.notAsked;

/// `settings` 화면의 저장 동작(결정 A59·A60·A63). 상태는 저장 중인 값입니다.
///
/// * 저장은 `updateProfile`(PATCH, 그 필드만)이고 응답이 새 사본이 됩니다. 사본이 바뀌면 화면 값과
///   앱 언어(`localeProvider`)가 따라 바뀝니다.
/// * 같은 필드에 같은 값의 저장이 진행 중이면 다시 보내지 않고 진행 중인 시도를 돌려줍니다(두 번
///   누르기). 같은 필드에 다른 값을 부르면 조용히 버리지 않고 [StateError]입니다(화면은 저장 중
///   그 줄을 비활성으로 두므로 이 경우를 만들지 않습니다).
/// * 실패는 [AppError]로 던지고 사본은 그대로라 화면은 이전 값입니다. 예상 밖 오류(플랫폼 SDK)는
///   요약만 crash 기록에 남기고(D64) [UnexpectedError]로 던집니다.
class SettingsController extends Notifier<Set<SettingsField>> {
  @override
  Set<SettingsField> build() => const {};

  final Map<SettingsField, ({Object? value, Future<void> attempt})> _inFlight =
      {};

  /// 이 기기의 아침 알림을 [setting]으로 저장하고 결과를 돌려줍니다(`updateDeviceNotification`).
  /// 같은 계정의 다른 기기는 바뀌지 않습니다(D157 ③).
  ///
  /// 꺼진 상태(`not_asked`, `disabled`)에서 켜면 OS 알림 권한을 먼저 묻습니다(notify-ask와
  /// 같은 `PushMessaging`). 거절이면 저장하지 않고 [NotifySaveOutcome.permissionDenied],
  /// 허락했지만 기기 토큰을 받지 못하면 저장하지 않고 [NotifySaveOutcome.tokenUnavailable]을
  /// 돌려줍니다(설정 알림 시트가 상황별 안내를 보임, D157 ⑥). 허락하면 토큰과 함께 이 기기를
  /// 다시 등록한 뒤 저장합니다. 이미 켜진 채 시각만 바꾸거나 끄면 권한을 묻지 않습니다.
  /// 등록이나 저장이 실패하면 [AppError]로 던집니다.
  Future<NotifySaveOutcome> setNotification(NotificationSetting setting) async {
    var outcome = NotifySaveOutcome.saved;
    await _run(SettingsField.notification, setting, () async {
      final device = ref.read(thisDeviceProvider.notifier);
      final current = (await device.ensure()).notification.status;
      final turningOn =
          setting.status == NotificationSettingStatusEnum.enabled &&
          current != NotificationSettingStatusEnum.enabled;
      if (turningOn) {
        outcome = await _enablePush();
        if (outcome != NotifySaveOutcome.saved) return;
      }
      await device.updateNotification(setting);
    });
    return outcome;
  }

  /// 앱 언어를 [language]로 저장합니다. 성공하면 앱 전체가 그 언어로 다시 그려집니다(A60).
  Future<void> setLanguage(Language language) => _run(
    SettingsField.language,
    language,
    () => ref
        .read(profileRepositoryProvider)
        .update(ProfilePatch(language: language)),
  );

  /// server에 refresh token 폐기를 시도한 뒤 로컬에서 로그아웃합니다(A63). 진입이 다시 계산돼
  /// 라우터가 `welcome`으로 보냅니다.
  Future<void> signOut() => _run(
    SettingsField.signOut,
    null,
    () => revokeAndSignOut(
      api: ref.read(restClientProvider),
      tokens: ref.read(tokenStoreProvider),
      releaseDevice: ref.read(deviceRegistrarProvider).releaseForSignOut,
      pending: ref.read(pendingRevocationsProvider),
    ),
  );

  Future<void> _run(
    SettingsField field,
    Object? value,
    Future<void> Function() action,
  ) {
    final running = _inFlight[field];
    if (running != null) {
      if (running.value != value) {
        throw StateError('$field 저장이 진행 중입니다. 끝난 뒤 다른 값을 저장하세요.');
      }
      return running.attempt;
    }
    state = {...state, field};
    final attempt = _guard(action).whenComplete(() {
      // `remove`는 지운 Future를 돌려주므로 버리는 Future가 없게 removeWhere를 씁니다.
      _inFlight.removeWhere((key, _) => key == field);
      if (ref.mounted) {
        state = {...state}..remove(field);
      }
    });
    _inFlight[field] = (value: value, attempt: attempt);
    return attempt;
  }

  Future<void> _guard(Future<void> Function() action) =>
      guardUnexpected(ref.read(crashReporterProvider), action);

  /// 알림 권한을 묻고, 허락이면 토큰과 함께 이 기기를 다시 등록합니다.
  Future<NotifySaveOutcome> _enablePush() async {
    final push = ref.read(pushMessagingProvider);
    if (!await push.requestPermission()) {
      // Android 13 이상은 미정과 거절을 구분하지 못하므로 요청 결과가 거절이면 거절로 봅니다.
      return NotifySaveOutcome.permissionDenied;
    }
    if (await push.token() == null) {
      return NotifySaveOutcome.tokenUnavailable;
    }
    // 켜기 동작 하나마다 새 키입니다. 실패하면 다시 누를 때 새 동작으로 다시 등록합니다.
    await ref.read(thisDeviceProvider.notifier).register();
    return NotifySaveOutcome.saved;
  }
}

/// 이 기기 알림 저장의 결과(D157 ⑥).
enum NotifySaveOutcome {
  /// 저장했습니다.
  saved,

  /// OS 알림 권한이 거절돼 저장하지 않았습니다. 기기 설정에서 허용하라는 안내를 보입니다.
  permissionDenied,

  /// 권한은 있지만 기기 토큰을 받지 못해 저장하지 않았습니다. 다시 시도를 보입니다.
  tokenUnavailable,
}

/// `settings` 화면의 저장 동작. 화면이 보이는 동안만 둡니다.
final NotifierProvider<SettingsController, Set<SettingsField>>
settingsControllerProvider =
    NotifierProvider.autoDispose<SettingsController, Set<SettingsField>>(
      SettingsController.new,
    );
