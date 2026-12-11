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
/// 바탕은 네이티브 스플래시와 같은 `bg.base`입니다. 책 그림과 열림 애니메이션은 앱 루트의
/// `SplashOpenHost`가 이 화면 위에 그리고(design 결정 V150, V151, D157 ⑦), 진입 계산이
/// 끝나면 다음 화면이나 오류가 그 위로 스며듭니다. 오류와 오프라인은 책 없이 `error-state`입니다.
class LaunchScreen extends ConsumerWidget {
  /// launch 화면을 만듭니다.
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final entry = ref.watch(entryStateProvider);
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
        body: SafeArea(
          child: ScreenStateView<void>(
            value: value,
            onRetry: () => ref.read(entryStateProvider.notifier).refresh(),
            // launch는 내용을 받아 그리는 컴포넌트가 없어 뼈가 없습니다. skeleton은 빈 자리로
            // "불러오는 중"만 스크린리더에 알립니다(V66, IA launch components: skeleton).
            skeleton: const SizedBox.expand(),
            data: (_) => const SizedBox.shrink(),
          ),
        ),
      ),
    );
  }
}
