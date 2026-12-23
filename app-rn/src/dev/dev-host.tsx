import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import type { DevSession } from './dev-session';
import { type ScenarioChoice, ScenarioPicker } from './scenario-picker';
import { changeSession, type SessionChange } from './session-change';

import { hideNativeSplash } from '@/core/platform/native-splash';

// 개발용이라 문구를 원고로 옮기지 않습니다.

export interface DevMode {
  readonly scenarios: readonly ScenarioChoice[];
  readonly start: (scenarioId: string, options: StartOptions) => Promise<DevSession>;
}

interface StartOptions {
  /** 같은 기기의 Flutter 앱이 남긴 값을 이어받아 시작합니다(업데이트 시험, fake 모드만). */
  readonly afterFlutter: boolean;
}

/**
 * 자동화가 시나리오를 고르는 링크. 예: `exp+myungli-diary://scenario/member`,
 * `exp+myungli-diary://scenario/member/after-flutter`, `exp+myungli-diary://scenario/member?hold=GET:/v1/chart`
 */
const SCENARIO_LINK = /:\/\/scenario\/([\w-]+)(\/after-flutter)?(?:\?(.*))?$/;

const DevSessionContext = createContext<DevSession | null>(null);

/** 지금 돌고 있는 시나리오. */
export function useDevSession(): DevSession {
  const session = use(DevSessionContext);
  if (session === null) throw new Error('DevHost 아래에서 불러야 합니다');
  return session;
}

type State =
  | { readonly status: 'idle' | 'starting' }
  | { readonly status: 'running'; readonly session: DevSession }
  | { readonly status: 'failed'; readonly error: unknown };

/** 개발용 앱의 최상위. 시나리오를 바꾸면 화면과 저장한 값을 모두 버리고 처음부터 시작합니다. */
export function DevHost({
  mode,
  initialScenarioId,
  children,
}: {
  mode: DevMode;
  initialScenarioId: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>({ status: 'starting' });
  // 같은 DB 파일을 쓰므로 앞 시나리오를 닫은 뒤에 다음 시나리오를 엽니다.
  const running = useRef<Promise<DevSession | null>>(Promise.resolve(null));

  /** 앞 시나리오를 닫고 `scenarioId`로 시작합니다. 비었으면 고를 때까지 기다립니다. */
  const start = useCallback(
    (
      scenarioId: string,
      options: StartOptions = { afterFlutter: false },
      change: SessionChange = {},
    ) => {
      running.current = running.current
        .then((session) => session?.close())
        .then(() => (scenarioId ? mode.start(scenarioId, options) : null))
        .then((session) => session && changeSession(session, change))
        .then(
          (session) => {
            setState(session ? { status: 'running', session } : { status: 'idle' });
            return session;
          },
          (error: unknown) => {
            setState({ status: 'failed', error });
            return null;
          },
        );
    },
    [mode],
  );

  const restart = useCallback(
    (scenarioId: string, options?: StartOptions, change?: SessionChange) => {
      setState({ status: 'starting' });
      start(scenarioId, options, change);
    },
    [start],
  );

  useEffect(() => {
    start(initialScenarioId);
  }, [start, initialScenarioId]);

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const [, scenarioId, afterFlutter, query] = SCENARIO_LINK.exec(url) ?? [];
      if (scenarioId !== undefined) {
        restart(
          scenarioId,
          { afterFlutter: afterFlutter !== undefined },
          Object.fromEntries(new URLSearchParams(query)),
        );
      }
    });
    return () => {
      subscription.remove();
    };
  }, [restart]);

  // 앱이 뜨지 않는 상태입니다. 뜨면 앱이 스스로 걷습니다.
  const isStopped = state.status === 'idle' || state.status === 'failed';
  useEffect(() => {
    if (isStopped) void hideNativeSplash();
  }, [isStopped]);

  switch (state.status) {
    case 'idle':
      return <Notice testID="scenario-idle" title="시나리오를 기다리는 중" />;
    case 'starting':
      return <Notice testID="scenario-starting" title="시나리오를 시작하는 중" />;
    case 'failed':
      return (
        <Notice
          testID="scenario-failed"
          title="시나리오를 시작하지 못했습니다"
          detail={String(state.error)}
        >
          <Pressable
            onPress={() => {
              restart(initialScenarioId);
            }}
          >
            <Text style={styles.retry}>처음 시나리오로 다시 시작</Text>
          </Pressable>
        </Notice>
      );
    case 'running':
      return (
        <DevSessionContext value={state.session}>
          {children}
          <ScenarioPicker
            currentId={state.session.scenarioId}
            scenarios={mode.scenarios}
            onSelect={(scenarioId) => {
              restart(scenarioId);
            }}
          />
        </DevSessionContext>
      );
  }
}

function Notice({
  testID,
  title,
  detail,
  children,
}: {
  testID: string;
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <View testID={testID} style={styles.notice}>
      <Text>{title}</Text>
      {detail !== undefined && <Text>{detail}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    backgroundColor: 'white',
  },
  retry: { padding: 12, textDecorationLine: 'underline' },
});
