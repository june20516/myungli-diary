import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { useLocales } from 'expo-localization';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useStore } from 'zustand';

import type { AppEnvironment } from './app-environment';
import { AppRoot } from './app-root';
import { type AppServices, createAppServices } from './app-services';
import { AppServicesContext } from './app-services-context';
import { EntryGate } from './entry-gate';
import { PushLink } from './push-link';
import { RootStack } from './root-stack';
import { ScreenBreadcrumbs } from './screen-breadcrumbs';

import { ClockProvider } from '@/core/clock/clock-context';
import { UnknownTimezone } from '@/core/clock/timezone';
import { resolveAppLocale } from '@/core/l10n/app-locale';
import { reportError } from '@/core/platform/crash-reporter';
import { deviceTimezone } from '@/core/platform/device-timezone';
import { profileCopyOptions } from '@/features/profile/application/profile-queries';

/** 앱. 켜지면 진입 갈래를 계산하고 그 갈래의 화면을 엽니다. */
export function App({ environment }: { environment: AppEnvironment }) {
  const [services] = useState(() => createAppServices(environment));
  useEffect(() => {
    void services.entry.start();
    return services.stop;
  }, [services]);
  useResumed(services);

  return (
    <AppServicesContext value={services}>
      <QueryClientProvider client={services.client}>
        <AppShell services={services} />
      </QueryClientProvider>
    </AppServicesContext>
  );
}

/** 언어와 시간대는 프로필 사본을 따르고, 사본이 없으면 기기를 따릅니다(A18, A60). */
function AppShell({ services }: { services: AppServices }) {
  const { clock, reporter, push, entry } = services;
  const state = useStore(entry.store, ({ snapshot }) => snapshot?.entry ?? null);
  const account = useStore(services.account);
  const { data: profile } = useQuery(profileCopyOptions(account?.profile ?? null));
  const [deviceLocale] = useLocales();
  const { language } = resolveAppLocale(deviceLocale, profile?.language ?? null);
  const reportUnknownTimezone = useCallback(() => {
    reportError(reporter, new UnknownTimezone());
  }, [reporter]);

  return (
    <AppRoot reporter={reporter} language={language}>
      <ClockProvider
        clock={clock}
        profileTimezone={profile?.currentTimezone ?? null}
        deviceTimezone={deviceTimezone}
        onUnknownTimezone={reportUnknownTimezone}
      >
        <EntryGate entry={{ state, isLoginCompleting: false }}>
          <ScreenBreadcrumbs />
          <PushLink push={push} />
          <RootStack />
        </EntryGate>
      </ClockProvider>
    </AppRoot>
  );
}

function useResumed(services: AppServices): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') services.resumed();
    });
    return () => {
      subscription.remove();
    };
  }, [services]);
}
