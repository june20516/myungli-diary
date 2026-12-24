import { getLocales } from 'expo-localization';
import { useRouter } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import { type ReactNode, useState } from 'react';
import { createStore } from 'zustand/vanilla';

import { allRoutes, screenRoutes } from './app-routes';
import { advanceTime } from './design-harness';
import { FakeCrashReporter } from './fake-crash-reporter';

import type { ScreenId } from '@/core/ia/ia';
import { resolveAppLocale } from '@/core/l10n/app-locale';
import type { EntryState } from '@/core/navigation/entry-state';
import { AppRoot } from '@/shell/app-root';
import type { AppServices } from '@/shell/app-services';
import { AppServicesContext } from '@/shell/app-services-context';
import { type Entry, EntryGate, useOpenLocation } from '@/shell/entry-gate';
import { PlaceholderScreen } from '@/shell/placeholder-screen';
import { RootStack } from '@/shell/root-stack';
import { ScreenBreadcrumbs } from '@/shell/screen-breadcrumbs';

const PAGE_TRANSITION = 400;

/** 화면은 모두 자리 표시로 둡니다. 화면의 내용과 상관없이 이동만 봅니다. */
const placeholderRoutes = () =>
  Object.fromEntries(
    screenRoutes.map((name) => {
      const id = name.replace('(tabs)/', '') as ScreenId;
      return [name, () => <PlaceholderScreen id={id} />];
    }),
  );

/** 하단 틀이 보는 내 정보. 비워 두어 배너 없이 이동만 봅니다. */
const servicesWithoutMe = {
  entry: { store: createStore(() => ({ snapshot: null, isComputing: false })) },
} as unknown as AppServices;

export interface TestApp {
  readonly reporter: FakeCrashReporter;
  /** 지금 화면의 경로와 query. */
  readonly location: () => string;
  /** 진입 갈래를 바꿉니다. */
  readonly enter: (
    state: EntryState | null,
    options?: Partial<Entry>,
    wait?: { until: number },
  ) => Promise<void>;
  /** 지금 화면 위에 쌓습니다. */
  readonly push: (location: string) => Promise<void>;
  /** 알림처럼 화면 밖에서 온 목적지를 엽니다. */
  readonly open: (location: string) => Promise<void>;
}

/**
 * 앱의 라우트와 탭 틀로 launch에서 시작합니다. 진입 갈래만 시험이 정합니다. 가짜 시계에서 불러야 합니다.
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
      <AppRoot reporter={reporter} language={resolveAppLocale(getLocales()[0], null).language}>
        <EntryGate entry={entry}>
          <Controls />
          <ScreenBreadcrumbs />
          <AppServicesContext value={servicesWithoutMe}>
            <RootStack />
          </AppServicesContext>
        </EntryGate>
      </AppRoot>
    );
  }

  await renderRouter(
    { ...allRoutes(), ...placeholderRoutes(), ...routes, _layout: Layout },
    { initialUrl: '/launch' },
  );
  await advanceTime(PAGE_TRANSITION);
  const settle = async (change: () => void, until = PAGE_TRANSITION) => {
    await act(() => {
      change();
    });
    await advanceTime(until);
  };
  return {
    reporter,
    location: () =>
      (screen as unknown as { getPathnameWithParams: () => string }).getPathnameWithParams(),
    enter: (next, options, wait) =>
      settle(() => {
        setEntry({ state: next, isLoginCompleting: false, ...options });
      }, wait?.until),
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
