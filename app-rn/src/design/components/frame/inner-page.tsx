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
  hasBack = true,
  actions,
  children,
}: {
  screenId: ScreenId & TitledScreenId;
  title: string;
  /** 거짓이면 돌아갈 곳이 있어도 뒤로 버튼을 숨깁니다. 떠나면 안 되는 일을 하는 동안 씁니다. */
  hasBack?: boolean;
  /** 앱 바 오른쪽 동작. */
  actions?: AppBarActions;
  children: ReactNode;
}) {
  return (
    <PageFrame
      testID={screenId}
      {...{ title, hasBack, actions }}
      titleSlotId={`${screenId}.bar.title`}
    >
      {children}
    </PageFrame>
  );
}

/** IA에 따로 없는 하위 화면의 틀. 생김새는 `InnerPage`와 같습니다. */
export function PageFrame({
  testID,
  title,
  titleSlotId,
  hasBack = true,
  actions,
  children,
}: {
  testID: string;
  title: string;
  titleSlotId?: SlotId;
  hasBack?: boolean;
  actions?: AppBarActions | undefined;
  children: ReactNode;
}) {
  const { top } = useSafeAreaInsets();
  const goBack = useGoBack();
  return (
    <View testID={testID} style={[styles.fill, { paddingTop: top }]}>
      <AppBar
        title={title}
        {...(titleSlotId && { titleSlotId })}
        onBack={hasBack ? goBack : undefined}
        actions={actions}
      />
      <View style={styles.fill}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
