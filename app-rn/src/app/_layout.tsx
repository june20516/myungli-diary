import { Stack } from 'expo-router';

import { appExtra } from '@/core/platform/app-extra';
import type * as fakeApp from '@/dev/fake-app';

export default function RootLayout() {
  const screens = <Stack screenOptions={{ headerShown: false }} />;
  // 출시 번들은 `__DEV__`가 false라 이 갈래와 `src/dev/`가 통째로 빠집니다. import로 바꾸면 함께 실립니다.
  if (__DEV__ && appExtra.fakeScenario !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { FakeApp } = require('@/dev/fake-app') as typeof fakeApp;
    return <FakeApp scenarioId={appExtra.fakeScenario}>{screens}</FakeApp>;
  }
  return screens;
}
