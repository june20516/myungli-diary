import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:myungli_diary/app/entry/entry_providers.dart';
import 'package:myungli_diary/core/ia/gen/ia.g.dart';
import 'package:myungli_diary/design/components/feedback/screen_state_view.dart';

/// IA `launch` 화면의 상태 id. 처리하는 상태를 레지스트리와 한곳에서 맞춥니다.
const launchHandledStates = {'loading', 'offline'};

/// 앱 시작 화면. 진입 갈래를 계산하는 동안 skeleton, 실패하면 오류와 다시 시도입니다.
///
/// 계산이 끝나면 라우터가 갈래별 화면으로 보내므로 값이 있는 모습은 그리지 않습니다.
/// 값이 남은 채 `hasError`인 경우(다시 시도 실패)도 값을 버리고 오류로 보입니다.
///
/// 계산하는 동안은 네이티브 스플래시와 같은 모습입니다(design 결정 V150, D157 ⑦): 바탕
/// `bg.base` 위 화면 전체(안전 영역이 아님) 가운데에 표지 288. 표지는 처음부터 보이고(300ms
/// 규칙과 상관없음) 스크린리더가 읽지 않습니다. 오류와 오프라인은 표지 없이 `error-state`입니다.
/// 광고 동의 창이 뜨면 표지를 거두고 바탕만 남깁니다(D157 ⑦).
class LaunchScreen extends ConsumerWidget {
  /// launch 화면을 만듭니다.
  const new({super.key});

  /// 표지 그림(Android 적응형 아이콘 전경, `tool/gen_app_icons.dart`가 1x~3x로 만듦).
  static const String markAsset = 'assets/brand/myungli/splash_mark.png';

  /// 표지 캔버스 크기(논리 px). 네이티브 스플래시의 288dp, 288pt와 같습니다.
  static const double markSize = 288;

  /// 표지를 찾는 테스트용 키.
  static const Key markKey = ValueKey('launch.mark');

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final entry = ref.watch(entryStateProvider);
    // 기기 준비의 창(광고 동의)은 launch가 끝난 뒤에 뜹니다. 창이 뜨면 표지를 거두고 바탕만
    // 남겨, 창이 스플래시 모습 위에 뜨지 않게 합니다(D157 ⑦, V150).
    final windowOpen = ref.watch(adConsentWindowProvider);
    // 다시 시도 중에는 이전 오류가 남아 있어도 skeleton이 나와야 합니다.
    final value = entry.hasError && !entry.isLoading
        ? AsyncValue<void>.error(
            entry.error!,
            entry.stackTrace ?? StackTrace.empty,
          )
        : const AsyncValue<void>.loading();
    return Semantics(
      identifier: ScreenIds.launch,
      child: Scaffold(
        key: const ValueKey(ScreenIds.launch),
        body: Stack(
          fit: StackFit.expand,
          children: [
            if (!value.hasError && !windowOpen)
              const Center(
                child: ExcludeSemantics(
                  child: Image(
                    key: markKey,
                    image: AssetImage(markAsset),
                    width: markSize,
                    height: markSize,
                    // 네이티브 스플래시에서 이어지므로 처음 프레임부터 그립니다.
                    gaplessPlayback: true,
                  ),
                ),
              ),
            SafeArea(
              child: ScreenStateView<void>(
                value: value,
                onRetry: () => ref.read(entryStateProvider.notifier).refresh(),
                // launch는 내용을 받아 그리는 컴포넌트가 없어 뼈가 없습니다. skeleton은 빈 자리로
                // "불러오는 중"만 스크린리더에 알립니다(V66, IA launch components: skeleton).
                skeleton: const SizedBox.expand(),
                data: (_) => const SizedBox.shrink(),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
