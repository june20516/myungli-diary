import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/update_recommend.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/core/l10n/gen/app_localizations.dart';
import 'package:myungli_diary/core/platform/crash_reporter.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/design/components/feedback/dialog.dart';
import 'package:pub_semver/pub_semver.dart';

/// 권장 업데이트 대화창(`today.update-recommend.*`, D154)을 띄우는 자리. 그리는 것은 없습니다.
///
/// 오늘 화면에 두고, 권할 버전([updateRecommendationProvider])이 생기면 한 실행에 그 버전마다
/// 한 번 기존 확인 창(`dialog` confirm)을 엽니다. "업데이트"는 스토어로 가고, "나중에"와 바깥
/// 누르기, 뒤로 가기는 그 권장 버전을 기기에 남겨 다시 묻지 않습니다.
class UpdateRecommendPrompt extends ConsumerStatefulWidget {
  /// 자리를 만듭니다.
  const new({super.key});

  @override
  ConsumerState<UpdateRecommendPrompt> createState() =>
      _UpdateRecommendPromptState();
}

class _UpdateRecommendPromptState extends ConsumerState<UpdateRecommendPrompt> {
  @override
  void initState() {
    super.initState();
    ref.listenManual<AsyncValue<Version?>>(updateRecommendationProvider, (
      _,
      next,
    ) {
      final version = next.value;
      if (version == null) return;
      // 빌드 중에 창을 쌓지 않게 이 프레임이 끝난 뒤 엽니다.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) unawaited(_prompt(version));
      });
    }, fireImmediately: true);
  }

  Future<void> _prompt(Version version) async {
    final controller = ref.read(updateRecommendControllerProvider.notifier);
    if (!controller.claim(version)) return;
    final l10n = AppLocalizations.of(context);
    final update = await showMyungliDialog(
      context,
      variant: DialogVariant.confirm,
      title: l10n.todayUpdateRecommendHead,
      body: l10n.todayUpdateRecommendBody,
      confirm: l10n.todayUpdateRecommendCtaUpdate,
      cancel: l10n.todayUpdateRecommendCtaLater,
      identifier: SlotIds.todayUpdateRecommendHead,
    );
    await guardUnexpected(
      ref.read(crashReporterProvider),
      () => update ? controller.update() : controller.later(version),
    ).catchError((Object _) {
      // 요약은 남겼습니다. 권장 안내라 사용자에게 따로 알리지 않습니다.
    });
  }

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}
