import type { ReactNode } from 'react';

import { readBundledFixture } from './bundled-fixtures';
import { DevHost } from './dev-host';

import { openAppDatabase } from '@/core/storage/open-app-database';

/** 앱에 실린 fixture와 기기의 DB로 도는 fake 모드. */
export function FakeApp({ scenarioId, children }: { scenarioId: string; children: ReactNode }) {
  return (
    <DevHost
      initialScenarioId={scenarioId}
      readFixture={readBundledFixture}
      openDatabase={openAppDatabase}
    >
      {children}
    </DevHost>
  );
}
