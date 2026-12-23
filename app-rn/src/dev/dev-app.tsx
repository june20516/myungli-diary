import { type ReactNode, useMemo } from 'react';

import type { DevSessionOptions } from '../../config/app-extra';
import { deviceFlutterData } from '../../modules/flutter-data';

import { readBundledFixture } from './bundled-fixtures';
import { DevHost, type DevMode } from './dev-host';
import { readScenarios, startFakeSession } from './fake-session';
import { STAGING_SCENARIOS, startStagingSession } from './staging-session';

import { openAppDatabase } from '@/core/storage/open-app-database';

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
  staging: (): DevMode => ({
    scenarios: STAGING_SCENARIOS.map((id) => ({ id, detail: 'staging' })),
    start: (scenarioId) => startStagingSession({ scenarioId, openDatabase: openAppDatabase }),
  }),
};

/** 시나리오로 도는 개발용 앱. */
export function DevApp({
  options: { kind, scenario },
  children,
}: {
  options: DevSessionOptions;
  children: ReactNode;
}) {
  const mode = useMemo(() => createMode[kind](), [kind]);
  return (
    <DevHost mode={mode} initialScenarioId={scenario}>
      {children}
    </DevHost>
  );
}
