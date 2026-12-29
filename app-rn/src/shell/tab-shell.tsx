import {
  createStandardRouterNavigator,
  type NavigationAction,
  type NavigatorContentProps,
  type RouterFactory,
  type TabNavigationState,
  TabRouter,
  type TabRouterOptions,
  useIsFocused,
} from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';

import { useAppServices } from './app-services-context';
import type { EntrySnapshot } from './entry/entry-controller';
import { ScreenErrorBoundary } from './screen-frame';
import { createTabReselect, TabReselectContext } from './tab-reselect';

import type { ScreenId } from '@/core/ia/ia';
import { ToastScope } from '@/design/components/feedback/toast-anchor';
import { BottomBar } from '@/design/components/frame/bottom-bar';
import { BottomBarInsetContext } from '@/design/components/frame/bottom-bar-inset';
import { BackdropHost } from '@/design/components/frame/frame-surface';
import type { Tab } from '@/design/components/frame/tab-bar';
import { TabSwitchStack } from '@/design/components/frame/tab-switch-stack';

/** 탭과 그 첫 화면. IA `tabs[].root`와 같습니다. */
export const tabRoots = {
  today: 'today',
  calendar: 'calendar',
  diary: 'diary-list',
  me: 'my-saju',
} as const satisfies Record<Tab, ScreenId>;

const tabs = Object.keys(tabRoots) as Tab[];

/** 광고 동의를 거쳤고(`ready`) 광고 제거 기간이 아니면 배너를 보입니다(D53). */
const canShowBanner = (snapshot: EntrySnapshot | null): boolean =>
  snapshot?.entry === 'ready' && snapshot.me?.adFree.active === false;

/** 탭 화면 넷 위에 하단 틀을 얹습니다. */
function TabShellContent({ state, descriptors, actions }: NavigatorContentProps<object>) {
  const insets = useSafeAreaInsets();
  const [barHeight, setBarHeight] = useState(0);
  const [reselect] = useState(createTabReselect);
  const isFocused = useIsFocused();
  const { entry } = useAppServices();
  const canShowAds = useStore(entry.store, ({ snapshot }) => canShowBanner(snapshot));
  const focusedRoot = state.routes[state.index]?.name;
  const selected = tabs.find((tab) => tabRoots[tab] === focusedRoot) ?? 'today';
  // 스크롤 목록의 끝이 하단 틀에 가리지 않게 틀의 높이를 안전 영역으로 줍니다.
  const contentInsets = { ...insets, bottom: Math.max(barHeight, insets.bottom) };
  return (
    <TabReselectContext value={reselect}>
      <BackdropHost
        behind={
          <BottomBarInsetContext value={barHeight}>
            <SafeAreaInsetsContext value={contentInsets}>
              <TabSwitchStack
                selectedKey={tabRoots[selected]}
                screens={state.routes.map(({ key, name }) => ({
                  key: name,
                  content: (
                    <ToastScope>
                      <ScreenErrorBoundary>{descriptors[key]?.render()}</ScreenErrorBoundary>
                    </ToastScope>
                  ),
                }))}
              />
            </SafeAreaInsetsContext>
          </BottomBarInsetContext>
        }
      >
        <View style={styles.bar}>
          <BottomBar
            selected={selected}
            onSelect={(tab) => {
              actions.navigate(tabRoots[tab]);
            }}
            onReselect={(tab) => {
              reselect.notify(tabRoots[tab]);
            }}
            // 위에 다른 화면이 쌓이면 배너를 떼고, 돌아오면 새로 불러옵니다.
            hasAdSlot={isFocused}
            canShowAds={canShowAds}
            onHeightChange={setBarHeight}
          />
        </View>
      </BackdropHost>
    </TabReselectContext>
  );
}

const Tabs = createStandardRouterNavigator(
  TabShellContent,
  // 라이브러리의 두 타입이 `exactOptionalPropertyTypes`에서만 어긋납니다.
  TabRouter as unknown as RouterFactory<
    TabNavigationState<Record<string, object | undefined>>,
    NavigationAction,
    TabRouterOptions
  >,
);

export function TabShell() {
  // 다른 탭에서 시스템 뒤로 가기를 누르면 첫 탭으로 가지 않고 앱을 나갑니다.
  return <Tabs backBehavior="none" />;
}

const styles = StyleSheet.create({ bar: { position: 'absolute', left: 0, right: 0, bottom: 0 } });
