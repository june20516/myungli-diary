import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router/react-navigation';
import { useEffect, useEffectEvent } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import { previewOptions } from '@/features/onboarding/application/onboarding-queries';
import { useOnboardingDraft } from '@/features/onboarding/application/use-onboarding-draft';
import { birthOf, isDraftComplete } from '@/features/onboarding/model/onboarding-draft';
import { PreviewBody } from '@/features/onboarding/presentation/preview-body';
import { useAppServices } from '@/shell/app-services-context';
import { useAppLocale } from '@/shell/use-app-locale';
import { useReturnToOnboardCall } from '@/shell/use-onboarding-flow';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function PreviewRoute() {
  const { previewBarTitle } = useMessages();
  const { input, previews } = useAppServices().onboarding;
  const { isKoreaRegion } = useAppLocale();
  const openScreen = useOpenScreen();
  const returnToCall = useReturnToOnboardCall();
  const { bottom } = useSafeAreaInsets();

  const saved = useOnboardingDraft(input);
  const { draft } = saved;
  const isComplete = draft !== null && isDraftComplete(draft, isKoreaRegion);
  const preview = useQuery(
    previewOptions(previews, isComplete ? birthOf(draft, isKoreaRegion) : null),
  );
  // 입력이 덜 찬 채 열렸으면 첫 단계에서 마저 받습니다. 로그인 화면이 덮은 동안(입력을 비우는 중)에는 두고 봅니다.
  useWhenOnTop(draft !== null && !isComplete, returnToCall);

  return (
    <InnerPage screenId="preview" title={previewBarTitle}>
      <View style={[styles.fill, { paddingBottom: bottom }]}>
        <PreviewBody
          state={{
            data: preview.data,
            error: saved.error ?? preview.error,
            isFetching: saved.isLoading || preview.isFetching,
          }}
          draft={draft}
          isKoreaRegion={isKoreaRegion}
          onRetry={saved.error ? saved.reload : preview.refetch}
          onLogin={() => {
            openScreen('login');
          }}
          onRestart={returnToCall}
        />
      </View>
    </InnerPage>
  );
}

/** 이 화면이 맨 위이고 `condition`이 맞으면 `action`을 합니다. */
function useWhenOnTop(condition: boolean, action: () => void): void {
  const isDue = useIsFocused() && condition;
  const run = useEffectEvent(action);
  useEffect(() => {
    if (isDue) run();
  }, [isDue]);
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
