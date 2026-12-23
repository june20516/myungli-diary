import { Stack, type StackNavigationProp } from 'expo-router/js-stack';
import { useNavigationState } from 'expo-router/react-navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useIsSignedIn } from './entry-gate';
import { ScreenFrame } from './screen-frame';

import { findScreen, isScreenId } from '@/core/ia/ia';
import { GoBackContext } from '@/core/navigation/go-back';
import { enteredParams, entersInPlace, swappedScreens } from '@/core/navigation/swap-screen';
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
      screenOptions={({ route }) => ({
        ...pagePushOptions(mode),
        ...(entersInPlace(route.params) && { animation: 'none' }),
        headerShown: false,
        cardStyle: { backgroundColor: colors.bgBase },
        // Android는 시스템 뒤로 가기를 씁니다.
        gestureEnabled: Platform.OS === 'ios',
      })}
      screenLayout={({ route, navigation, children }: ScreenLayoutProps) => (
        <StackedScreen route={route} navigation={navigation}>
          {children}
        </StackedScreen>
      )}
    >
      {/* 앱을 열 때의 첫 화면은 움직이지 않고 바로 보입니다. */}
      <Stack.Screen name="launch" options={{ animation: 'none' }} />
      {/*
        js-stack은 쌓인 화면의 수가 바뀔 때만 아래 화면을 떼고 붙입니다. 서로 바꿔 넣는 화면 아래에서 떼면, 바꾼 뒤
        뒤로 갈 때 붙지 않아 빈 화면이 비칩니다.
      */}
      {swappedScreens.map((name) => (
        <Stack.Screen key={name} name={name} options={{ detachPreviousScreen: false }} />
      ))}
    </Stack>
  );
}

type Navigation = StackNavigationProp<Record<string, object | undefined>>;

interface ScreenLayoutProps {
  route: { key: string; name: string; params?: object | undefined };
  navigation: Navigation;
  children: ReactNode;
}

function StackedScreen({ route, navigation, children }: ScreenLayoutProps) {
  const isActive = useIsSettled(navigation);
  const isBlocked = useIsBlocked(route.name);
  const isInPlace = entersInPlace(route.params);
  useEffect(() => {
    if (isInPlace) navigation.setParams(enteredParams);
  }, [isInPlace, navigation]);
  const isBottom = useNavigationState(({ routes }) => routes[0]?.key === route.key);
  return (
    <GoBackContext value={isBottom ? undefined : navigation.goBack}>
      <ScreenFrame isActive={isActive}>{!isBlocked && children}</ScreenFrame>
    </GoBackContext>
  );
}

/**
 * 로그인하지 않고 연 회원 화면인지. `EntryGate`가 곧 돌려보내므로 만들지 않습니다. 보던 중에 로그아웃된 화면은 다음
 * 화면이 덮을 때까지 그대로 둡니다.
 */
function useIsBlocked(name: string): boolean {
  const isSignedIn = useIsSignedIn();
  const [wasSignedIn] = useState(isSignedIn);
  const isMemberOnly =
    name === '(tabs)' || (isScreenId(name) && findScreen(name)?.auth === 'member');
  return isMemberOnly && !isSignedIn && !wasSignedIn;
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
