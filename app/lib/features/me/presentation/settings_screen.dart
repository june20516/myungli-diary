import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/app/router/app_router.dart';
import 'package:myungli_diary/core/api/app_error.dart';
import 'package:myungli_diary/core/api/gen/model/ad_free.dart';
import 'package:myungli_diary/core/api/gen/model/city.dart';
import 'package:myungli_diary/core/api/gen/model/language.dart';
import 'package:myungli_diary/core/api/gen/model/notification_setting.dart';
import 'package:myungli_diary/core/api/gen/model/profile.dart';
import 'package:myungli_diary/core/clock/clock.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/error_messages.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/design/components/action/settings_row.dart';
import 'package:myungli_diary/design/components/feedback/dialog.dart';
import 'package:myungli_diary/design/components/feedback/load_feedback.dart';
import 'package:myungli_diary/design/components/feedback/toast.dart';
import 'package:myungli_diary/design/components/frame/app_bar.dart';
import 'package:myungli_diary/design/components/frame/sheet.dart';
import 'package:myungli_diary/design/elements/app_icon.dart';
import 'package:myungli_diary/design/interaction/single_open_guard.dart';
import 'package:myungli_diary/design/tokens/gen/tokens.g.dart';
import 'package:myungli_diary/features/contact/application/contact_controller.dart';
import 'package:myungli_diary/features/me/application/app_version_label.dart';
import 'package:myungli_diary/features/me/application/settings_controller.dart';
import 'package:myungli_diary/features/me/presentation/settings_sheets.dart';
import 'package:myungli_diary/features/me/presentation/settings_version_label.dart';
import 'package:myungli_diary/features/profile/application/profile_providers.dart';
import 'package:myungli_diary/features/purchase/model/ad_free_date.dart';
import 'package:phosphor_glyphs/phosphor_glyphs.dart';

/// 설정 메뉴 줄 앞 아이콘(`settings-row` `parts.leading.icons`, 줄 이름 ARB 키 → Phosphor).
abstract final class _SettingsIcons {
  static const AppGlyph notify = AppGlyph(
    light: PhosphorIconsLight.bell,
    regular: PhosphorIconsRegular.bell,
  );
  static const AppGlyph adFree = AppGlyph(
    light: PhosphorIconsLight.prohibit,
    regular: PhosphorIconsRegular.prohibit,
  );
  static const AppGlyph language = AppGlyph(
    light: PhosphorIconsLight.translate,
    regular: PhosphorIconsRegular.translate,
  );
  static const AppGlyph profileEdit = AppGlyph(
    light: PhosphorIconsLight.userCircle,
    regular: PhosphorIconsRegular.userCircle,
  );
  static const AppGlyph calcBasis = AppGlyph(
    light: PhosphorIconsLight.globeHemisphereEast,
    regular: PhosphorIconsRegular.globeHemisphereEast,
  );
  static const AppGlyph loginMethods = AppGlyph(
    light: PhosphorIconsLight.key,
    regular: PhosphorIconsRegular.key,
  );
  static const AppGlyph legal = AppGlyph(
    light: PhosphorIconsLight.fileText,
    regular: PhosphorIconsRegular.fileText,
  );
  static const AppGlyph contact = AppGlyph(
    light: PhosphorIconsLight.chatCircleText,
    regular: PhosphorIconsRegular.chatCircleText,
  );
  static const AppGlyph logout = AppGlyph(
    light: PhosphorIconsLight.signOut,
    regular: PhosphorIconsRegular.signOut,
  );
  static const AppGlyph accountDelete = AppGlyph(
    light: PhosphorIconsLight.trash,
    regular: PhosphorIconsRegular.trash,
  );
}

/// IA `settings`의 출구 대상. `welcome`은 로그아웃 뒤 진입이 다시 계산돼 라우터 redirect가
/// 보내는 곳이고, `birthplace`는 언어 변경 뒤 출생지 안내에서 엽니다.
const Set<String> settingsExits = {
  ScreenIds.adFree,
  ScreenIds.loginMethods,
  ScreenIds.profileEdit,
  ScreenIds.birthplace,
  ScreenIds.calcBasis,
  ScreenIds.accountDelete,
  ScreenIds.legal,
  ScreenIds.contact,
  ScreenIds.welcome,
};

/// 알림 값 글자: 켜짐이면 그 언어의 시각(예 "오전 8:00"), 아니면 "꺼짐"입니다.
String notificationLabel(AppLocalizations l10n, NotificationSetting setting) {
  final time = notifyTimeOf(setting.time);
  if (setting.status != NotificationSettingStatusEnum.enabled || time == null) {
    return l10n.settingsNotifyOff;
  }
  return DateFormat.jm(l10n.localeName)
      .format(DateTime(2000, 1, 1, time.hour, time.minute));
}

/// 광고 제거 줄의 남은 기간 글자(`settingsAdFreeLabelActive`). 활성이 아니면 null입니다.
///
/// 만료 시각(UTC)을 프로필 시간대의 날짜로 보입니다.
String? adFreeLabel(AppLocalizations l10n, AdFree? adFree, String timezone) {
  final date = adFreeExpiryDate(l10n.localeName, adFree, timezone);
  return date == null ? null : l10n.settingsAdFreeLabelActive(date);
}

/// 설정(`settings`, 결정 A59·A60·A63, D79).
///
/// 묶음 네 개(`settings-row`): ① 알림 시각·언어(값 줄, 시트를 엶) ② 광고 제거(활성이면 만료
/// 날짜) ③ 로그인 수단·정보 수정·계산 기준·약관·정책 ④ 로그아웃·계정 삭제(`destructive`). 기본 깊이 줄은
/// 없습니다(D79).
///
/// * 알림 시각·언어 값은 프로필 사본(없으면 `getProfile`로 받음)입니다. 받는 동안 그 두 줄은 값
///   없이 비활성이고, 받지 못하면 오류 toast를 보이고 두 줄 중 하나를 누르면 다시 받습니다.
///   저장 중에는 그 줄이 비활성이고, 실패하면 오류 toast와 이전 값입니다.
/// * 시트·다음 화면이 열리는 동안(닫히기 전) 다른 줄을 다시 눌러도 또 열지 않고, 로그아웃
///   중에는 모든 줄이 비활성입니다.
/// * 언어를 한국어가 아닌 말로 바꾸는 데 성공하고 출생지를 묻지 않았으면 출생지 안내 시트를
///   띄웁니다. 버튼은 `birthplace` 수정 모드를 열고, 고른 도시는 무거운 변경이라(A6) 저장하지
///   않고 `profile-edit`에 `extra`로 넘깁니다(확인 창은 그 화면이 띄움).
/// * 로그아웃은 확인 창(`settings.logout.confirm`) 뒤 `revokeAndSignOut`입니다.
class SettingsScreen extends ConsumerStatefulWidget {
  /// settings 화면을 만듭니다.
  const new({super.key});

  /// 알림 시각 줄.
  static const Key notifyRowKey = ValueKey('settings.row.notify');

  /// 언어 줄.
  static const Key languageRowKey = ValueKey('settings.row.language');

  /// 광고 제거 줄.
  static const Key adFreeRowKey = ValueKey(SlotIds.settingsAdFreeLabel);

  /// 로그인 수단 줄.
  static const Key loginMethodsRowKey = ValueKey('settings.row.login-methods');

  /// 정보 수정 줄.
  static const Key profileEditRowKey = ValueKey('settings.row.profile-edit');

  /// 계산 기준 줄.
  static const Key calcBasisRowKey = ValueKey('settings.row.calc-basis');

  /// 약관·정책 줄.
  static const Key legalRowKey = ValueKey('settings.row.legal');

  /// 문의하기 줄을 찾는 테스트용 키.
  static const Key contactRowKey = ValueKey('settings.row.contact');

  /// 로그아웃 줄.
  static const Key logoutRowKey = ValueKey('settings.row.logout');

  /// 목록 맨 아래 버전 표기를 찾는 테스트용 키.
  static const Key versionLabelKey = ValueKey('settings.version');

  /// 계정 삭제 줄.
  static const Key accountDeleteRowKey = ValueKey(
    'settings.row.account-delete',
  );

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen>
    with SingleOpenGuard<SettingsScreen> {
  SettingsController get _controller =>
      ref.read(settingsControllerProvider.notifier);

  @override
  void initState() {
    super.initState();
    // 프로필을 받지 못하면 이유를 알립니다(다시 받을 때마다 새 오류면 다시 알림).
    listenLoadErrorToast(ref, context, profileProvider);
  }

  /// 받지 못한 프로필을 다시 받습니다.
  void _reloadProfile() => ref.invalidate(profileProvider);

  /// [action]을 기다리고, 실패하면 오류 toast를 보입니다. 성공하면 true입니다.
  Future<bool> _save(Future<void> Function() action) async {
    try {
      await action();
      return true;
    } on AppError catch (error) {
      if (mounted) {
        showMyungliToast(
          context,
          errorMessage(AppLocalizations.of(context), error),
        );
      }
      return false;
    }
  }

  Future<void> _editNotification(Profile profile) async {
    final current =
        ref.read(thisDeviceProvider)?.notification ??
        NotificationSetting(status: NotificationSettingStatusEnum.notAsked);
    final chosen = await showMyungliSheet<NotificationSetting>(
      context,
      size: SheetSize.half,
      semanticLabel: AppLocalizations.of(context).settingsNotifyLabel,
      builder: (_) => NotifyTimeSheet(initial: current),
    );
    if (chosen == null || !mounted) return;
    await _save(() => _controller.setNotification(chosen));
  }

  Future<void> _editLanguage(Profile profile) async {
    final chosen = await showMyungliSheet<Language>(
      context,
      size: SheetSize.half,
      semanticLabel: AppLocalizations.of(context).settingsLanguageLabel,
      builder: (_) => LanguageSheet(current: profile.language),
    );
    if (chosen == null || !mounted) return;
    // 언어만 바꾸므로 출생지는 바꾸기 전 사본 그대로입니다.
    final place = profile.birth.place.status;
    final saved = await _save(() => _controller.setLanguage(chosen));
    // 저장이 실패하면 언어도 안내도 그대로입니다(Review Focus 3).
    if (!saved || !mounted || !offersBirthplaceNotice(chosen, place)) return;
    await _offerBirthplace();
  }

  Future<void> _offerBirthplace() async {
    final enter = await showMyungliSheet<bool>(
      context,
      size: SheetSize.half,
      semanticLabel: AppLocalizations.of(context).birthplaceBarTitle,
      builder: (_) => const BirthplaceNoticeSheet(),
    );
    if (enter != true || !mounted) return;
    final city = await context.push<City>(editModePathOf(ScreenIds.birthplace));
    if (city == null || !mounted) return;
    // 출생지는 무거운 변경(A6)이라 여기서 저장하지 않고, 확인 창을 띄우는 정보 수정에 넘깁니다.
    await context.push<void>(pathOf(ScreenIds.profileEdit), extra: city);
  }

  Future<void> _logout() async {
    final l10n = AppLocalizations.of(context);
    final confirmed = await showMyungliDialog(
      context,
      variant: DialogVariant.confirm,
      title: l10n.settingsLogoutConfirm,
      confirm: l10n.settingsLogoutConfirmLogout,
      cancel: l10n.settingsLogoutConfirmCancel,
      identifier: SlotIds.settingsLogoutConfirm,
    );
    if (!confirmed || !mounted) return;
    // 성공하면 진입이 다시 계산돼 라우터가 welcome으로 보냅니다.
    await _save(_controller.signOut);
  }

  void _open(String screenId) =>
      guardOpen(() => context.push<void>(pathOf(screenId)));

  /// 문의를 보내고 돌아왔으면 이 화면에서 `contact.sent.toast`를 보입니다(design V55).
  void _showContactSentToast() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !ref.read(contactSentNoticeProvider.notifier).consume()) {
        return;
      }
      showMyungliToast(
        context,
        AppLocalizations.of(context).contactSentToast,
        identifier: SlotIds.contactSentToast,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    if (ref.watch(contactSentNoticeProvider)) _showContactSentToast();
    final saving = ref.watch(settingsControllerProvider);
    final profileState = ref.watch(profileProvider);
    // 알림은 계정이 아니라 이 기기의 설정입니다(D157 ③). 등록 전이면 비워 둡니다.
    final deviceNotification = ref.watch(thisDeviceProvider)?.notification;
    final profile = profileState.value;
    final profileFailed = profileState.failedWithoutValue;
    final adFree = adFreeLabel(
      l10n,
      ref.watch(meProvider)?.adFree,
      ref.watch(profileTimezoneProvider),
    );
    final bottom = MediaQuery.viewPaddingOf(context).bottom;

    // 로그아웃 중에는 모든 줄, 저장 중에는 그 값의 줄이 비활성입니다.
    final signingOut = saving.contains(SettingsField.signOut);
    VoidCallback? whenIdle(VoidCallback action, {SettingsField? field}) =>
        signingOut || (field != null && saving.contains(field)) ? null : action;

    /// 프로필 값 줄: 값이 있으면 [edit], 받지 못했으면 다시 받기, 받는 중이면 비활성.
    VoidCallback? profileRow(
      SettingsField field,
      Future<void> Function(Profile profile) edit,
    ) {
      if (profile != null) {
        return whenIdle(() => guardOpen(() => edit(profile)), field: field);
      }
      return profileFailed ? whenIdle(_reloadProfile) : null;
    }

    return Semantics(
      identifier: ScreenIds.settings,
      child: Scaffold(
        key: const ValueKey(ScreenIds.settings),
        body: SafeArea(
          bottom: false,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              MyungliAppBar.inner(
                title: l10n.settingsBarTitle,
                titleIdentifier: SlotIds.settingsBarTitle,
                // 스택 바닥(딥링크·복원)이면 돌아갈 곳이 없어 숨깁니다.
                showBack: MyungliAppBar.canGoBack(context),
              ),
              Expanded(
                child: ListView(
                  padding: EdgeInsets.fromLTRB(
                    Space.s20,
                    Space.s8,
                    Space.s20,
                    Space.s24 + bottom,
                  ),
                  children: [
                    SettingsGroup(
                      children: [
                        SettingsRow(
                          key: SettingsScreen.notifyRowKey,
                          variant: SettingsRowVariant.value,
                          label: l10n.settingsNotifyLabel,
                          leading: _SettingsIcons.notify,
                          value: profile == null || deviceNotification == null
                              ? null
                              : notificationLabel(l10n, deviceNotification),
                          onTap: profileRow(
                            SettingsField.notification,
                            _editNotification,
                          ),
                        ),
                        SettingsRow(
                          key: SettingsScreen.languageRowKey,
                          variant: SettingsRowVariant.value,
                          label: l10n.settingsLanguageLabel,
                          leading: _SettingsIcons.language,
                          value: profile == null
                              ? null
                              : languageNameOf(profile.language),
                          onTap: profileRow(
                            SettingsField.language,
                            _editLanguage,
                          ),
                        ),
                      ],
                    ),
                    SettingsGroup(
                      children: [
                        SettingsRow(
                          key: SettingsScreen.adFreeRowKey,
                          identifier: SlotIds.settingsAdFreeLabel,
                          variant: adFree == null
                              ? SettingsRowVariant.navigate
                              : SettingsRowVariant.value,
                          label: l10n.settingsAdFreeLabel,
                          leading: _SettingsIcons.adFree,
                          value: adFree,
                          onTap: whenIdle(() => _open(ScreenIds.adFree)),
                        ),
                      ],
                    ),
                    SettingsGroup(
                      children: [
                        // 다른 화면 제목과 같은 줄 이름은 그 화면 제목 원고를 씁니다(A64).
                        SettingsRow(
                          key: SettingsScreen.loginMethodsRowKey,
                          variant: SettingsRowVariant.navigate,
                          label: l10n.loginMethodsBarTitle,
                          leading: _SettingsIcons.loginMethods,
                          onTap: whenIdle(() => _open(ScreenIds.loginMethods)),
                        ),
                        SettingsRow(
                          key: SettingsScreen.profileEditRowKey,
                          variant: SettingsRowVariant.navigate,
                          label: l10n.profileEditBarTitle,
                          leading: _SettingsIcons.profileEdit,
                          onTap: whenIdle(() => _open(ScreenIds.profileEdit)),
                        ),
                        SettingsRow(
                          key: SettingsScreen.calcBasisRowKey,
                          variant: SettingsRowVariant.navigate,
                          label: l10n.calcBasisBarTitle,
                          leading: _SettingsIcons.calcBasis,
                          onTap: whenIdle(() => _open(ScreenIds.calcBasis)),
                        ),
                        SettingsRow(
                          key: SettingsScreen.legalRowKey,
                          variant: SettingsRowVariant.navigate,
                          label: l10n.legalBarTitle,
                          leading: _SettingsIcons.legal,
                          onTap: whenIdle(() => _open(ScreenIds.legal)),
                        ),
                        // 문의하기(D102). 줄 이름은 writing 원고
                        // `settingsContactLabel`(W53)입니다.
                        SettingsRow(
                          key: SettingsScreen.contactRowKey,
                          variant: SettingsRowVariant.navigate,
                          label: l10n.settingsContactLabel,
                          leading: _SettingsIcons.contact,
                          onTap: whenIdle(() => _open(ScreenIds.contact)),
                        ),
                      ],
                    ),
                    SettingsGroup(
                      children: [
                        SettingsRow(
                          key: SettingsScreen.logoutRowKey,
                          variant: SettingsRowVariant.destructive,
                          label: l10n.settingsLogoutLabel,
                          leading: _SettingsIcons.logout,
                          onTap: whenIdle(() => guardOpen(_logout)),
                        ),
                        SettingsRow(
                          key: SettingsScreen.accountDeleteRowKey,
                          variant: SettingsRowVariant.destructive,
                          label: l10n.accountDeleteBarTitle,
                          leading: _SettingsIcons.accountDelete,
                          onTap: whenIdle(() => _open(ScreenIds.accountDelete)),
                        ),
                      ],
                    ),
                    const _VersionLabel(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 목록 맨 아래 현재 앱 버전(D154). 버전을 읽기 전이거나 읽지 못하면 비워 둡니다.
class _VersionLabel extends ConsumerWidget {
  const new();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final build = ref.watch(installedBuildProvider).value;
    if (build == null) return const SizedBox.shrink();
    final label = appVersionLabel(
      AppLocalizations.of(context),
      build,
      ref.watch(buildEnvProvider),
    );
    return SettingsVersionLabel(
      key: SettingsScreen.versionLabelKey,
      text: label.text,
      slot: label.slot,
    );
  }
}
