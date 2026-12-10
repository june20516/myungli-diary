import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/model/language.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/known_language.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/error_messages.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/design/components/action/primary_button.dart';
import 'package:myungli_diary/design/components/action/settings_row.dart';
import 'package:myungli_diary/design/components/feedback/notice_banner.dart';
import 'package:myungli_diary/design/components/feedback/toast.dart';
import 'package:myungli_diary/design/components/frame/sheet.dart';
import 'package:myungli_diary/design/components/input/time_picker.dart';
import 'package:myungli_diary/design/interaction/motion_prefs.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';
import 'package:myungli_diary/design/theme/myungli_tokens.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';
import 'package:myungli_diary/features/me/application/settings_controller.dart';
import 'package:myungli_diary/features/onboarding/application/notify_ask_controller.dart';

/// 언어마다 그 언어로 쓴 자기 이름. 번역하지 않는 고유 이름이라 코드 상수입니다(A64).
const Map<Language, String> languageNames = {
  Language.ko: '한국어',
  Language.en: 'English',
  Language.ja: '日本語',
};

/// [language]의 자기 이름. 계약에 없는 언어는 기본 언어로 봅니다(A78, [knownLanguageOf]).
String languageNameOf(Language language) =>
    languageNames[knownLanguageOf(language)]!;

/// 알림을 처음 켤 때 휠이 가리키는 시각(notify-ask와 같은 08:00).
const TimeOfDay defaultNotifyTime = TimeOfDay(hour: 8, minute: 0);

/// 꺼진 휠의 투명도(`time-picker` 모름과 같은 0.35).
const double _offOpacity = 0.35;

/// 계약의 `HH:MM`(분은 5의 배수)을 휠 값으로 읽습니다. 읽을 수 없으면 null입니다.
TimeOfDay? notifyTimeOf(String? hhmm) {
  final match = RegExp(r'^(\d{2}):(\d{2})$').firstMatch(hhmm ?? '');
  if (match == null) return null;
  final hour = int.parse(match[1]!);
  final minute = int.parse(match[2]!);
  if (hour > 23 || minute > 59) return null;
  // 휠은 5분 단위라 그 밖의 분은 아래 칸으로 맞춥니다(계약상 5의 배수).
  return TimeOfDay(hour: hour, minute: minute - minute % 5);
}

/// 알림 시트의 상황(D157 ⑥, design `settings-row` "알림 시트 상황별 안내").
enum _NotifyPhase {
  /// 고르는 중. 저장 버튼입니다.
  idle,

  /// 저장 중. 저장 버튼에 `loading`입니다.
  saving,

  /// 켜려는데 OS 권한이 거절됨. `notify-denied` 배너와 설정 열기 버튼입니다.
  denied,

  /// 켜려는데 기기 등록(또는 저장)이 실패함. `error` 배너와 다시 시도 버튼입니다.
  failed,
}

/// 알림 시각 시트(A59, `time-picker` `notify` half): 켜고 끄는 줄, 5분 단위 휠, 저장 버튼.
///
/// 저장을 누르면 이 기기 알림을 저장하고([SettingsController.setNotification]) 성공하면
/// true를 돌려주며 닫힙니다. 처음 값과 같으면 저장하지 않고 닫습니다. 꺼져 있으면 휠은 흐리게
/// 두고 돌릴 수 없습니다.
///
/// 켜려 할 때의 상황별 안내(D157 ⑥, 결정 V150):
/// * OS 권한 미정이면 OS 창을 먼저 띄웁니다(controller). 거절이면 제목 아래 `notify-denied`
///   배너와 저장 버튼 자리의 설정 열기를 보이고, 누르면 기기의 이 앱 알림 설정을 엽니다.
/// * 설정에서 허용하고 돌아오면(앱 재개) 배너가 빠지고 그 자리에서 등록과 저장을 이어 가며,
///   성공하면 닫습니다. 여전히 거절이면 모습이 그대로입니다.
/// * 등록이나 저장이 실패하면 `error` 배너와 다시 시도를 보입니다.
/// * 끔으로 돌리면 배너가 빠지고 버튼은 저장으로 돌아갑니다. 켬과 고른 시각은 그대로 남습니다.
///
/// 끄거나 시각만 바꾸다 실패하면 안내 토스트를 보이고 시트에 남습니다.
class NotifyTimeSheet extends ConsumerStatefulWidget {
  /// 지금 값 [initial]로 시트를 만듭니다.
  const new({required this.initial, super.key = sheetKey});

  /// 시트를 찾는 테스트용 키.
  static const Key sheetKey = ValueKey('settings.notify.sheet');

  /// 저장 버튼(설정 열기, 다시 시도 자리 포함)을 찾는 테스트용 키.
  static const Key saveKey = ValueKey('settings.notify.save');

  /// 상황별 안내 배너를 찾는 테스트용 키.
  static const Key bannerKey = ValueKey('settings.notify.banner');

  /// 지금 알림 값.
  final NotificationSetting initial;

  @override
  ConsumerState<NotifyTimeSheet> createState() => _NotifyTimeSheetState();
}

class _NotifyTimeSheetState extends ConsumerState<NotifyTimeSheet> {
  late bool _on =
      widget.initial.status == NotificationSettingStatusEnum.enabled;
  late TimeOfDay _time = notifyTimeOf(widget.initial.time) ?? defaultNotifyTime;
  _NotifyPhase _phase = _NotifyPhase.idle;

  /// 마지막으로 보인 배너 상황. 배너가 빠지는 동안 모습을 그대로 두려고 기억합니다.
  _NotifyPhase _bannerPhase = _NotifyPhase.denied;

  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    // 설정에서 돌아오는 것을 알아채도록 처음부터 듣습니다.
    _lifecycle = AppLifecycleListener(onResume: _onResume);
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  NotificationSetting get _chosen => _on
      ? NotificationSetting(
          status: NotificationSettingStatusEnum.enabled,
          time: formatNotificationTime(_time),
        )
      : NotificationSetting(status: NotificationSettingStatusEnum.disabled);

  bool get _changed {
    final initial = widget.initial;
    final wasOn = initial.status == NotificationSettingStatusEnum.enabled;
    if (_on != wasOn) return true;
    return _on && formatNotificationTime(_time) != initial.time;
  }

  bool get _turningOn =>
      _on && widget.initial.status != NotificationSettingStatusEnum.enabled;

  void _setPhase(_NotifyPhase phase) {
    if (!mounted) return;
    setState(() {
      _phase = phase;
      if (phase == _NotifyPhase.denied || phase == _NotifyPhase.failed) {
        _bannerPhase = phase;
      }
    });
  }

  Future<void> _save() async {
    if (!_changed) {
      Navigator.of(context).pop();
      return;
    }
    final l10n = AppLocalizations.of(context);
    final turningOn = _turningOn;
    _setPhase(_NotifyPhase.saving);
    try {
      final outcome = await ref
          .read(settingsControllerProvider.notifier)
          .setNotification(_chosen);
      if (!mounted) return;
      switch (outcome) {
        case NotifySaveOutcome.saved:
          Navigator.of(context).pop(true);
        case NotifySaveOutcome.permissionDenied:
          _setPhase(_NotifyPhase.denied);
        case NotifySaveOutcome.tokenUnavailable:
          _setPhase(_NotifyPhase.failed);
      }
    } on AppError catch (error) {
      if (!mounted) return;
      if (turningOn) {
        _setPhase(_NotifyPhase.failed);
        return;
      }
      _setPhase(_NotifyPhase.idle);
      showMyungliToast(context, errorMessage(l10n, error));
    }
  }

  Future<void> _openSettings() async {
    try {
      await ref.read(notificationSettingsOpenerProvider).open();
    } on Object catch (error, stack) {
      // 열지 못해도 안내 문구가 기기 설정에서 허용하라고 알리므로 요약만 남깁니다(D64).
      recordUnlessAppError(ref.read(crashReporterProvider), error, stack);
    }
  }

  /// 설정에서 돌아오면 권한을 다시 보고, 허용됐으면 그 자리에서 등록과 저장을 이어 갑니다.
  Future<void> _onResume() async {
    if (_phase != _NotifyPhase.denied || !_on) return;
    final permission = await ref.read(pushMessagingProvider).permission();
    if (!mounted || _phase != _NotifyPhase.denied) return;
    if (permission != PushPermission.granted) return;
    await _save();
  }

  void _onToggle(bool value) {
    setState(() {
      _on = value;
      // 끄면 안내가 빠지고 버튼은 저장으로 돌아갑니다.
      if (!value && _phase != _NotifyPhase.saving) _phase = _NotifyPhase.idle;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final tokens = context.tokens;
    final duration = MotionPrefs.of(context).reduceMotion
        ? Duration.zero
        : Motion.short;
    final saving = _phase == _NotifyPhase.saving;
    final bannerShown =
        _phase == _NotifyPhase.denied || _phase == _NotifyPhase.failed;
    final deniedBanner = _bannerPhase == _NotifyPhase.denied;
    // 글자가 커져 내용이 시트를 넘으면 휠 쪽만 스크롤하고 저장 버튼은 아래에 둡니다.
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Flexible(
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SheetHeading(
                  child: Text(
                    l10n.settingsNotifyLabel,
                    style: tokens.typography.title.copyWith(
                      color: tokens.colors.textPrimary,
                    ),
                  ),
                ),
                const SizedBox(height: Space.s12),
                NoticeBanner(
                  key: NotifyTimeSheet.bannerKey,
                  variant: deniedBanner
                      ? NoticeBannerVariant.notifyDenied
                      : NoticeBannerVariant.error,
                  message: deniedBanner
                      ? l10n.settingsNotifyDeniedBody
                      : l10n.settingsNotifyRegisterFailed,
                  identifier: deniedBanner
                      ? SlotIds.settingsNotifyDeniedBody
                      : SlotIds.settingsNotifyRegisterFailed,
                  present: bannerShown,
                  inSheet: true,
                ),
                SettingsGroup(
                  children: [
                    SettingsRow(
                      variant: SettingsRowVariant.toggle,
                      // 줄 이름은 notify-ask 화면 이름 원고("알림")를 다시 씁니다(A64).
                      label: l10n.notifyAskBarTitle,
                      toggled: _on,
                      onToggle: saving ? null : _onToggle,
                    ),
                  ],
                ),
                IgnorePointer(
                  ignoring: !_on || saving,
                  child: AnimatedOpacity(
                    duration: duration,
                    curve: Motion.seep,
                    opacity: _on ? 1 : _offOpacity,
                    child: ExcludeSemantics(
                      excluding: !_on,
                      child: TimePicker(
                        variant: TimePickerVariant.notify,
                        value: _time,
                        onChanged: (value) => setState(() => _time = value),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: Space.s20),
        PrimaryButton(
          key: NotifyTimeSheet.saveKey,
          label: switch (_phase) {
            _NotifyPhase.denied => l10n.settingsNotifyDeniedCta,
            _NotifyPhase.failed => l10n.settingsNotifyRegisterFailedCta,
            _NotifyPhase.idle || _NotifyPhase.saving => l10n.onboardingSave,
          },
          identifier: _phase == _NotifyPhase.denied
              ? SlotIds.settingsNotifyDeniedCta
              : null,
          loading: saving,
          onPressed: switch (_phase) {
            _NotifyPhase.denied => _openSettings,
            _NotifyPhase.saving => null,
            _NotifyPhase.idle || _NotifyPhase.failed => _save,
          },
        ),
      ],
    );
  }
}

/// 언어 시트(A60): 세 언어를 `settings-row`로 늘어놓고, 누르면 그 언어를 돌려주며 닫힙니다.
///
/// 지금 언어 줄은 고른 줄(`select`, 끝 체크)이고, 다시 누르면 바꾸지 않고 닫힙니다.
class LanguageSheet extends StatelessWidget {
  /// 지금 언어 [current]로 시트를 만듭니다.
  const new({required this.current, super.key = sheetKey});

  /// 시트를 찾는 테스트용 키.
  static const Key sheetKey = ValueKey('settings.language.sheet');

  /// [language] 줄을 찾는 테스트용 키.
  static Key rowKey(Language language) =>
      ValueKey('settings.language.${language.value}');

  /// 지금 언어.
  final Language current;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final tokens = context.tokens;
    return SingleChildScrollView(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SheetHeading(
            child: Text(
              l10n.settingsLanguageLabel,
              style: tokens.typography.title.copyWith(
                color: tokens.colors.textPrimary,
              ),
            ),
          ),
          const SizedBox(height: Space.s12),
          SettingsGroup(
            children: [
              for (final language in languageNames.keys)
                // 언어 이름은 그 언어의 글꼴로 그립니다(한국어 글꼴에는 日本語 글자가 없음).
                Theme(
                  data: buildTheme(
                    brightness: Theme.of(context).brightness,
                    locale: Locale(language.value),
                  ),
                  child: SettingsRow(
                    key: rowKey(language),
                    variant: SettingsRowVariant.select,
                    label: languageNameOf(language),
                    selected: language == knownLanguageOf(current),
                    // 지금 언어를 다시 누르면 바꾸지 않고 시트만 닫힙니다.
                    onTap: () => Navigator.of(context).pop(
                      language == knownLanguageOf(current) ? null : language,
                    ),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

/// 출생지 안내 시트(`settings.language.birthplace-notice`, A60·D29): 한국 밖에서 태어났으면
/// 출생지를 입력하라는 안내와 "출생지 입력하기" 버튼. 버튼을 누르면 true를 돌려주며 닫힙니다.
class BirthplaceNoticeSheet extends StatelessWidget {
  /// 안내 시트를 만듭니다.
  const new({
    super.key = const ValueKey(SlotIds.settingsLanguageBirthplaceNotice),
  });

  /// "출생지 입력하기" 버튼을 찾는 테스트용 키.
  static const Key ctaKey = ValueKey('settings.language.birthplace-notice.cta');

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final tokens = context.tokens;
    return Semantics(
      identifier: SlotIds.settingsLanguageBirthplaceNotice,
      container: true,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SheetHeading(
              child: Text(
                l10n.settingsLanguageBirthplaceNotice,
                style: tokens.typography.subtitle.copyWith(
                  color: tokens.colors.textPrimary,
                ),
              ),
            ),
            const SizedBox(height: Space.s24),
            PrimaryButton(
              key: ctaKey,
              label: l10n.settingsLanguageBirthplaceNoticeCta,
              onPressed: () => Navigator.of(context).pop(true),
            ),
          ],
        ),
      ),
    );
  }
}
