import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';

import { useAppServices } from './app-services-context';

import { ScreenState } from '@/design/components/feedback/screen-state';

/**
 * 앱을 켠 화면. 진입 갈래를 계산하는 동안 비어 있고(스크린리더에만 알림), 실패하면 오류와 다시 시도를 보입니다.
 * 계산이 끝나면 `EntryGate`가 다음 화면을 엽니다.
 */
export function LaunchScreen() {
  const { entry } = useAppServices();
  const { error, isComputing } = useStore(entry.store);
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View testID="launch" style={[styles.fill, { paddingTop: top, paddingBottom: bottom }]}>
      <ScreenState
        state={{ data: undefined, error, isFetching: isComputing }}
        onRetry={entry.refresh}
        skeleton={<View style={StyleSheet.absoluteFill} />}
        data={() => null}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
