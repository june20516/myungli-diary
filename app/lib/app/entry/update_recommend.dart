import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/app/entry/entry_state.dart';
import 'package:myungli_diary/core/api/gen/model/app_config.dart';
import 'package:myungli_diary/core/platform/platform_providers.dart';
import 'package:myungli_diary/core/storage/device_flags.dart';
import 'package:pub_semver/pub_semver.dart';

/// [platform]의 권장 버전(`AppConfig.recommendedVersion`, D154).
///
/// 필드가 없거나 `0.0.0`이면 권장 없음이라 null입니다(계약 설명, AQ3-S1). 해석할 수 없는
/// 값도 권장 없음으로 봅니다. 권장은 막는 화면이 아니므로 잘못된 값으로 앱을 멈추지 않습니다.
Version? recommendedVersionFor(AppConfig config, TargetPlatform platform) {
  final recommended = config.recommendedVersion;
  if (recommended == null) return null;
  final raw = platform == TargetPlatform.android
      ? recommended.android
      : recommended.ios;
  final Version version;
  try {
    version = parseAppVersion(raw);
  } on FormatException {
    return null;
  }
  return version == Version.none ? null : version;
}

/// 권장 업데이트 대화창을 띄울지(D154).
///
/// 앱이 최소 버전 이상이고([minimum] 미만이면 강제 업데이트 화면만), 권장 버전([recommended])
/// 미만이며, 이 기기에서 "나중에"를 고른 버전([dismissed])보다 권장 버전이 높을 때만입니다.
bool shouldRecommendUpdate({
  required Version app,
  required Version minimum,
  required Version? recommended,
  required Version? dismissed,
}) =>
    recommended != null &&
    app >= minimum &&
    app < recommended &&
    (dismissed == null || dismissed < recommended);

/// 지금 권할 업데이트 버전. 진입이 `ready`이고 [shouldRecommendUpdate]면 그 권장 버전, 아니면
/// null입니다. 진입이 다시 계산되면(앱 설정을 다시 받음) 다시 판정합니다.
final updateRecommendationProvider = FutureProvider<Version?>((ref) async {
  if (ref.watch(entryProvider) != EntryState.ready) return null;
  final config = ref.watch(entryAppConfigProvider);
  if (config == null) return null;
  final platform = ref.watch(targetPlatformProvider);
  final recommended = recommendedVersionFor(config, platform);
  if (recommended == null) return null;
  final flags = ref.watch(deviceFlagsStoreProvider);
  final dismissedRaw = await flags.readString(updateRecommendDismissedKey);
  Version? dismissed;
  if (dismissedRaw != null) {
    try {
      dismissed = Version.parse(dismissedRaw);
    } on FormatException {
      // 읽을 수 없는 기록은 없는 것으로 봅니다(다시 한 번 묻습니다).
    }
  }
  final show = shouldRecommendUpdate(
    app: await ref.watch(appVersionProvider.future),
    minimum: parseAppVersion(minimumVersionFor(config, platform)),
    recommended: recommended,
    dismissed: dismissed,
  );
  return show ? recommended : null;
});

/// 권장 업데이트 대화창의 동작. 상태는 이번 실행에서 이미 띄운 권장 버전들입니다.
///
/// 같은 실행에서 같은 권장 버전은 한 번만 띄웁니다("업데이트"를 눌러 스토어에 다녀와도 오늘
/// 화면이 다시 만들어질 때 또 뜨지 않게). 다음 실행에서는 "나중에"를 고르지 않았으면 다시 뜹니다.
class UpdateRecommendController extends Notifier<Set<Version>> {
  @override
  Set<Version> build() => const {};

  /// [version]을 이번 실행에서 아직 띄우지 않았으면 띄운 것으로 표시하고 true를 돌려줍니다.
  bool claim(Version version) {
    if (state.contains(version)) return false;
    state = {...state, version};
    return true;
  }

  /// "나중에": [version]을 기기에 남겨 이 권장 버전으로는 다시 묻지 않습니다.
  Future<void> later(Version version) async {
    await ref
        .read(deviceFlagsStoreProvider)
        .writeString(updateRecommendDismissedKey, value: '$version');
    ref.invalidate(updateRecommendationProvider);
  }

  /// "업데이트": 강제 업데이트와 같은 스토어 경로(TestFlight 설치본은 TestFlight, #1258)로 갑니다.
  Future<void> update() => ref.read(storeLauncherProvider).openStore();
}

/// 권장 업데이트 대화창의 동작. 앱이 떠 있는 동안 둡니다.
final updateRecommendControllerProvider =
    NotifierProvider<UpdateRecommendController, Set<Version>>(
      UpdateRecommendController.new,
    );
