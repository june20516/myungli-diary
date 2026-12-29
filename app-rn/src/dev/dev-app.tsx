import { usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { DevSessionOptions } from '../../config/app-extra';
import { deviceFlutterData } from '../../modules/flutter-data';

import { readBundledFixture } from './bundled-fixtures';
import { devEnvironmentOf, SILENT_REPORTER } from './dev-environment';
import { DevHost, type DevMode, useDevSession } from './dev-host';
import { readScenarios, startFakeSession } from './fake-session';
import { STAGING_SCENARIOS, startStagingSession } from './staging-session';

import { pathOf } from '@/core/ia/ia';
import { appExtra } from '@/core/platform/app-extra';
import { createAppCheckTokenSource } from '@/core/platform/firebase-app-check';
import { osShareSheet } from '@/core/platform/os-share';
import { openAppDatabase } from '@/core/storage/open-app-database';
import { App } from '@/shell/app';

const createMode = {
  /** 앱에 실린 fixture로 답하는 대역 서버. */
  fake: (): DevMode => ({
    scenarios: readScenarios(readBundledFixture).map(({ id, today, timezone }) => ({
      id,
      detail: `${today} ${timezone}`,
    })),
    start: (scenarioId, { afterFlutter }) =>
      startFakeSession({
        scenarioId,
        readFixture: readBundledFixture,
        openDatabase: openAppDatabase,
        flutter: afterFlutter ? deviceFlutterData() : undefined,
      }),
  }),
  /** relay가 준비한 계정으로 붙는 staging server. */
  staging: (): DevMode => {
    const appCheckToken = createAppCheckTokenSource(appExtra.appCheckDebugToken, SILENT_REPORTER);
    return {
      scenarios: STAGING_SCENARIOS.map((id) => ({ id, detail: 'staging' })),
      start: (scenarioId) =>
        startStagingSession({ scenarioId, openDatabase: openAppDatabase, appCheckToken }),
    };
  },
};

/** 시나리오로 도는 개발용 앱. */
export function DevApp({ options: { kind, scenario } }: { options: DevSessionOptions }) {
  const mode = useMemo(() => createMode[kind](), [kind]);
  return (
    <DevHost mode={mode} initialScenarioId={scenario}>
      <ScenarioApp />
    </DevHost>
  );
}

function ScenarioApp() {
  const session = useDevSession();
  const [isShown, setIsShown] = useState(false);
  const environment = useMemo(
    () => ({
      ...devEnvironmentOf(session, appExtra.apiBaseUrl),
      // 계정이나 거래가 남지 않아 실제 것을 씁니다.
      shareSheet: osShareSheet,
      onSplashGone: () => {
        setIsShown(true);
      },
    }),
    [session],
  );
  useOpenPath(session.openPath);
  return (
    <>
      <App environment={environment} />
      {isShown && <ShownMark />}
    </>
  );
}

/**
 * 스플래시가 걷혔다는 표식. 덮개는 접근성에서 숨겨져 자동화가 볼 수 없어서, 화면을 찍는 흐름이 이것을 기다립니다.
 */
const ShownMark = () => (
  <View testID="scenario-shown" accessible pointerEvents="none" style={styles.mark} />
);

/** 첫 화면에 닿으면 `path`를 그 위에 엽니다. */
function useOpenPath(path: string | undefined): void {
  const router = useRouter();
  const hasArrived = usePathname() !== pathOf('launch');
  const isOpened = useRef(false);
  useEffect(() => {
    if (path === undefined || !hasArrived || isOpened.current) return;
    isOpened.current = true;
    // 링크로 받은 글자라 expo-router가 만든 경로 타입과 대조하지 않습니다.
    router.push(path);
  }, [path, hasArrived, router]);
}

const styles = StyleSheet.create({
  // Android는 상태 표시줄에 가려진 요소를 자동화에 보이지 않습니다.
  mark: { position: 'absolute', top: '50%', left: 0, width: 1, height: 1 },
});
