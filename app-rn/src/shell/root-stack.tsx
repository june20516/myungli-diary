import { Stack, type StackNavigationProp } from 'expo-router/js-stack';
import { type ReactNode, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { ScreenFrame } from './screen-frame';

import { useMotionPrefs } from '@/design/interaction/motion-prefs';
import { pagePushOptions } from '@/design/interaction/page-push';
import { motionModeOf, patterns } from '@/design/interaction/patterns';
import { useTheme } from '@/design/theme/theme';

/** 앱의 화면을 쌓는 뿌리. 탭 화면 넷은 `(tabs)` 하나로 쌓입니다. */
export function RootStack() {
  const { colors } = useTheme();
  const mode = motionModeOf(patterns.pagePush, useMotionPrefs());
  return (
    <Stack
      screenOptions={{
        ...pagePushOptions(mode),
        headerShown: false,
        cardStyle: { backgroundColor: colors.bgBase },
        // Android는 시스템 뒤로 가기를 씁니다.
        gestureEnabled: Platform.OS === 'ios',
      }}
      screenLayout={({ navigation, children }: ScreenLayoutProps) => (
        <StackedScreen navigation={navigation}>{children}</StackedScreen>
      )}
    >
      {/* 앱을 열 때의 첫 화면은 움직이지 않고 바로 보입니다. */}
      <Stack.Screen name="launch" options={{ animation: 'none' }} />
    </Stack>
  );
}

type Navigation = StackNavigationProp<Record<string, undefined>>;

interface ScreenLayoutProps {
  navigation: Navigation;
  children: ReactNode;
}

function StackedScreen({ navigation, children }: ScreenLayoutProps) {
  return <ScreenFrame isActive={useIsSettled(navigation)}>{children}</ScreenFrame>;
}

/** 다 들어왔고 위에 다른 화면이 없는지. */
function useIsSettled(navigation: Navigation): boolean {
  const [isFocused, setIsFocused] = useState(() => navigation.isFocused());
  const [isEntering, setIsEntering] = useState(false);
  useEffect(() => {
    const stops = [
      navigation.addListener('focus', () => {
        setIsFocused(true);
      }),
      navigation.addListener('blur', () => {
        setIsFocused(false);
      }),
      navigation.addListener('transitionStart', ({ data }) => {
        setIsEntering(!data.closing);
      }),
      navigation.addListener('transitionEnd', () => {
        setIsEntering(false);
      }),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, [navigation]);
  return isFocused && !isEntering;
}
