import { appExtra } from '@/core/platform/app-extra';
import { startFirebase } from '@/core/platform/firebase-setup';
import { createFirebasePush } from '@/core/platform/push';
import type * as devApp from '@/dev/dev-app';
import { AppRoot } from '@/shell/app-root';
import { EntryGate } from '@/shell/entry-gate';
import { PushLink } from '@/shell/push-link';
import { RootStack } from '@/shell/root-stack';
import { ScreenBreadcrumbs } from '@/shell/screen-breadcrumbs';

const reporter = appExtra.devSession ? null : startFirebase().reporter;
const push = reporter && createFirebasePush(reporter);

export default function RootLayout() {
  const app = (
    <AppRoot reporter={reporter}>
      {/* 진입 계산은 4-1에서 잇습니다. */}
      <EntryGate entry={{ state: 'ready', isLoginCompleting: false }}>
        <ScreenBreadcrumbs />
        {push && <PushLink push={push} />}
        <RootStack />
      </EntryGate>
    </AppRoot>
  );
  // 출시 번들은 `__DEV__`가 false라 이 갈래와 `src/dev/`가 통째로 빠집니다. import로 바꾸면 함께 실립니다.
  if (__DEV__ && appExtra.devSession) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DevApp } = require('@/dev/dev-app') as typeof devApp;
    return <DevApp options={appExtra.devSession}>{app}</DevApp>;
  }
  return app;
}
