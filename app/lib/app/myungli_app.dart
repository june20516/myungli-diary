import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/dev/scenario_picker.dart';
import 'package:myungli_diary/app/entry/account_linker.dart';
import 'package:myungli_diary/app/entry/device_registrar.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/app/entry/leftover_draft_cleaner.dart';
import 'package:myungli_diary/app/entry/sign_out_cleaner.dart';
import 'package:myungli_diary/app/entry/this_device.dart';
import 'package:myungli_diary/app/router/app_router.dart';
import 'package:myungli_diary/app/splash/splash_open_host.dart';
import 'package:myungli_diary/core/api/api_providers.dart';
import 'package:myungli_diary/core/api/http_client.dart';
import 'package:myungli_diary/core/clock/clock.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/device_locale.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/platform/push.dart';
import 'package:myungli_diary/design/components/sentence/depth_link.dart';
import 'package:myungli_diary/design/theme/app_theme.dart';
import 'package:myungli_diary/features/depth/application/insight_expiry_relock.dart';
import 'package:myungli_diary/features/monetization/application/insight_providers.dart';
import 'package:myungli_diary/features/profile/application/timezone_sync.dart';

/// 앱 루트: 라우터, 라이트·다크 테마(기기 설정), 로케일(ko·en·ja)을 엮습니다.
class MyungliApp extends ConsumerWidget {
  /// 앱 루트를 만듭니다.
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // 계정 연결, 로그아웃 정리, 알림 기기 토큰 갱신, 남은 온보딩 입력 정리 담당을 앱이 떠 있는 동안
    // 붙들어 둡니다.
    ref
      ..watch(accountLinkerProvider)
      ..watch(signOutCleanerProvider)
      ..watch(deviceRegistrarProvider)
      ..watch(leftoverDraftCleanerProvider);
    final locale = ref.watch(localeProvider);
    final showDevMenu =
        kDebugMode && ref.watch(apiModeProvider) == ApiMode.fake;
    return MaterialApp.router(
      routerConfig: ref.watch(routerProvider),
      onGenerateTitle: (context) => AppLocalizations.of(context).appTitle,
      theme: buildTheme(brightness: Brightness.light, locale: locale),
      darkTheme: buildTheme(brightness: Brightness.dark, locale: locale),
      locale: locale,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      localeResolutionCallback: (device, supported) =>
          Locale(resolveAppLanguage(device ?? locale).value),
      builder: (context, child) {
        final content = child ?? const SizedBox.shrink();
        return AppLifecycleHooks(
          // 앱을 열면 스플래시 열림 애니메이션을 한 번 얹습니다(D157 ⑦, V151).
          child: SplashOpenHost(
            // 근거 아이콘은 어느 화면, 시트에서든 지금 열람 권한이 있으면 그라데이션입니다(V112).
            child: Consumer(
              builder: (context, ref, _) {
                // 근거 열람 권한이 끝나면 열린 응답을 다시 받아 잠급니다(D132).
                ref.watch(insightExpiryRelockProvider);
                return EvidenceUnlockedScope(
                  unlocked: ref.watch(insightOpenProvider),
                  child: showDevMenu ? DevMenuTrigger(child: content) : content,
                );
              },
            ),
          ),
        );
      },
    );
  }
}

/// 앱 셸 수준의 hook을 모읍니다: 다시 앞으로 올 때 하는 일, 알림 열기, 알림 채널 이름.
///
/// 알림으로 앱이 열리면(꺼진 상태에서 시작 [PushMessaging.initialOpen], 실행 중
/// [PushMessaging.opens]) 그 화면 경로로 `go`합니다. 진입 계산 전이면 라우터가 그 경로를
/// 기억했다가 계산 뒤 돌려주고, 갈래가 허용하지 않으면 갈래의 첫 화면으로 보냅니다.
class AppLifecycleHooks extends ConsumerStatefulWidget {
  /// [child]를 감싸 생명주기를 듣습니다.
  const new({required this.child, super.key});

  /// 앱 내용.
  final Widget child;

  @override
  ConsumerState<AppLifecycleHooks> createState() => _AppLifecycleHooksState();
}

class _AppLifecycleHooksState extends ConsumerState<AppLifecycleHooks>
    with WidgetsBindingObserver {
  StreamSubscription<PushOpen>? _pushOpens;
  String? _morningChannelName;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    final push = ref.read(pushMessagingProvider);
    _pushOpens = push.opens.listen(_openFromPush);
    unawaited(_openInitialPush(push));
    // 진입이 ready가 될 때(이미 ready로 시작한 경우 포함) 기기 시간대를 한 번 맞춰 봅니다.
    ref.listenManual(entryProvider, (previous, next) {
      if (next == EntryState.ready && previous != EntryState.ready) {
        unawaited(ref.read(timezoneSyncProvider).syncIfChanged());
      }
    }, fireImmediately: true);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 아침 알림 채널 이름은 기기 설정에 보이는 글이라 앱 언어가 정해지거나 바뀔 때마다
    // 다시 만듭니다(같은 id면 이름만 바뀜, W46).
    final name = Localizations.of<AppLocalizations>(
      context,
      AppLocalizations,
    )?.systemPushChannelMorning;
    if (name != null && name != _morningChannelName) {
      _morningChannelName = name;
      unawaited(ref.read(notificationChannelsProvider).ensureMorning(name));
    }
  }

  @override
  void dispose() {
    unawaited(_pushOpens?.cancel());
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  Future<void> _openInitialPush(PushMessaging push) async {
    try {
      final open = await push.initialOpen();
      if (open != null && mounted) {
        _openFromPush(open);
      }
    } on Object catch (error, stack) {
      // 알림 사건을 읽지 못해도 앱은 갈래의 첫 화면으로 정상 진입합니다.
      ref.read(crashReporterProvider).record(CrashSummary.from(error), stack);
    }
  }

  void _openFromPush(PushOpen open) =>
      ref.read(routerProvider).go(pathOf(open.screenId));

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed) {
      return;
    }
    // 백그라운드에서 자정이 지났을 수 있어 타이머를 기다리지 않고 바로 다시 확인합니다.
    // 사본이 없으면 "오늘"이 기기 시간대를 따르므로 기기 시간대도 다시 읽습니다.
    // 근거 열람 권한도 백그라운드에서 끝났을 수 있어 다시 계산합니다(D132, 광고로 연 근거는 2시간).
    ref
      ..invalidate(deviceTimezoneNameProvider)
      ..invalidate(todayProvider)
      ..invalidate(currentInsightProvider);
    // 구매·보고 계정 연결이 실패했으면 다시 시도합니다(이미 연결됐으면 거름).
    ref.read(accountLinkerProvider).linkFromEntry(ref.read(entryStateProvider));
    // 기기 시간대가 프로필 사본과 다르면 server에 알립니다.
    unawaited(ref.read(timezoneSyncProvider).syncIfChanged());
    // 기기 설정에서 알림 권한을 끄고 돌아왔으면 이 기기 알림을 끕니다(D157 ⑥ 보완, #1699).
    unawaited(ref.read(thisDeviceProvider.notifier).disableIfPermissionOff());
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
