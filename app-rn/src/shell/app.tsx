import { QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useStore } from 'zustand';

import type { AppEnvironment } from './app-environment';
import { AppRoot } from './app-root';
import { type AppServices, createAppServices } from './app-services';
import { AppServicesContext } from './app-services-context';
import { EntryGate } from './entry-gate';
import { EvidenceUnlockedScope } from './evidence-unlocked-scope';
import { PushLink } from './push-link';
import { RootStack } from './root-stack';
import { ScreenBreadcrumbs } from './screen-breadcrumbs';
import { SplashHost } from './splash/splash-host';
import { useAppLocale, useProfileCopy } from './use-app-locale';

import { ClockProvider } from '@/core/clock/clock-context';
import { UnknownTimezone } from '@/core/clock/timezone';
import { BannerAdContext } from '@/core/platform/ads';
import { reportError } from '@/core/platform/crash-reporter';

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
  const { clock, reporter, push, entry, login, device, splash, ads } = services;
  const state = useStore(entry.store, ({ snapshot }) => snapshot?.entry ?? null);
  const isComputing = useStore(entry.store, (status) => status.isComputing);
  const isLoginCompleting = useStore(login.completing, (count) => count > 0);
  const { data: profile } = useProfileCopy();
  const { language } = useAppLocale();
  const reportUnknownTimezone = useCallback(() => {
    reportError(reporter, new UnknownTimezone());
  }, [reporter]);

  return (
    <AppRoot reporter={reporter} language={language}>
      <ClockProvider
        clock={clock}
        profileTimezone={profile?.currentTimezone ?? null}
        deviceTimezone={device.timezone}
        onUnknownTimezone={reportUnknownTimezone}
      >
        <SplashHost gate={splash} isEntryReady={!isComputing}>
          <EntryGate entry={{ state, isLoginCompleting }}>
            <ScreenBreadcrumbs />
            <PushLink push={push} />
            <EvidenceUnlockedScope services={services}>
              <BannerAdContext value={ads.Banner}>
                <RootStack />
              </BannerAdContext>
            </EvidenceUnlockedScope>
          </EntryGate>
        </SplashHost>
        {ads.Overlay && <ads.Overlay />}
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
