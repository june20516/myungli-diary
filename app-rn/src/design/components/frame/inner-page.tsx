import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar, type AppBarActions } from './app-bar';

import type { ScreenId, SlotId } from '@/core/ia/ia';
import { useGoBack } from '@/core/navigation/go-back';

/** 앱 바 제목 자리가 있는 화면. */
type TitledScreenId =
  Extract<SlotId, `${string}.bar.title`> extends `${infer Id}.bar.title` ? Id : never;

/** 앱 바와 본문으로 된 안쪽 화면의 틀. 아래 안전 영역은 본문이 비웁니다. */
export function InnerPage({
  screenId,
  title,
  actions,
  children,
}: {
  screenId: ScreenId & TitledScreenId;
  title: string;
  /** 앱 바 오른쪽 동작. */
  actions?: AppBarActions;
  children: ReactNode;
}) {
  return (
    <PageFrame testID={screenId} {...{ title, actions }} titleSlotId={`${screenId}.bar.title`}>
      {children}
    </PageFrame>
  );
}

/** IA에 따로 없는 하위 화면의 틀. 생김새는 `InnerPage`와 같습니다. */
export function PageFrame({
  testID,
  title,
  titleSlotId,
  actions,
  children,
}: {
  testID: string;
  title: string;
  titleSlotId?: SlotId;
  actions?: AppBarActions | undefined;
  children: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <View testID={testID} style={[styles.fill, { paddingTop: top }]}>
      <AppBar
        title={title}
        {...(titleSlotId && { titleSlotId })}
        onBack={useGoBack()}
        actions={actions}
      />
      <View style={styles.fill}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
