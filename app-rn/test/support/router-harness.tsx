import { useRouter } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { type ReactNode, useState } from 'react';

import { loadRoute, screenRoutes } from './app-routes';
import { advanceTime } from './design-harness';
import { FakeCrashReporter } from './fake-crash-reporter';

import type { EntryState } from '@/core/navigation/entry-state';
import { AppRoot } from '@/shell/app-root';
import { type Entry, EntryGate, useOpenLocation } from '@/shell/entry-gate';
import { RootStack } from '@/shell/root-stack';
import { ScreenBreadcrumbs } from '@/shell/screen-breadcrumbs';

const PAGE_TRANSITION = 400;

const appRoutes = () =>
  Object.fromEntries(
    [...screenRoutes, '(tabs)/_layout', '+not-found'].map((name) => [name, loadRoute(name)]),
  );

export interface TestApp {
  readonly reporter: FakeCrashReporter;
  /** 지금 화면의 경로와 query. */
  readonly location: () => string;
  /** 진입 갈래를 바꿉니다. */
  readonly enter: (state: EntryState | null, options?: Partial<Entry>) => Promise<void>;
  /** 지금 화면 위에 쌓습니다. */
  readonly push: (location: string) => Promise<void>;
  /** 알림처럼 화면 밖에서 온 목적지를 엽니다. */
  readonly open: (location: string) => Promise<void>;
}

/**
 * 앱의 라우트 파일을 그대로 써서 launch에서 시작합니다. 진입 갈래만 시험이 정합니다. 가짜 시계에서 불러야 합니다.
 */
export async function startApp(
  state: EntryState | null,
  { routes = {} }: { routes?: Record<string, () => ReactNode> } = {},
): Promise<TestApp> {
  const reporter = new FakeCrashReporter();
  let setEntry: (entry: Entry) => void = () => undefined;
  let openLocation: (location: string) => void = () => undefined;

  let router: ReturnType<typeof useRouter> | undefined;

  function Controls() {
    router = useRouter();
    openLocation = useOpenLocation();
    return null;
  }
  function Layout() {
    const [entry, set] = useState<Entry>({ state, isLoginCompleting: false });
    setEntry = set;
    return (
      <AppRoot reporter={reporter}>
        <EntryGate entry={entry}>
          <Controls />
          <ScreenBreadcrumbs />
          <RootStack />
        </EntryGate>
      </AppRoot>
    );
  }

  await renderRouter({ ...appRoutes(), ...routes, _layout: Layout }, { initialUrl: '/launch' });
  await advanceTime(PAGE_TRANSITION);
  const settle = async (change: () => void) => {
    await act(() => {
      change();
    });
    await advanceTime(PAGE_TRANSITION);
  };
  return {
    reporter,
    location: () =>
      (screen as unknown as { getPathnameWithParams: () => string }).getPathnameWithParams(),
    enter: (next, options) =>
      settle(() => {
        setEntry({ state: next, isLoginCompleting: false, ...options });
      }),
    push: (location) =>
      settle(() => {
        router?.push(location);
      }),
    open: (location) =>
      settle(() => {
        openLocation(location);
      }),
  };
}
