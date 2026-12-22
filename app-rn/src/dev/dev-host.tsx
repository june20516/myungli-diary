import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type FakeSession, type OpenDatabase, startFakeSession } from './fake-session';
import { ScenarioPicker } from './scenario-picker';

import type { ReadFixture } from '@/core/api/fake/fixtures';

// 개발용이라 문구를 원고로 옮기지 않습니다.

const FakeSessionContext = createContext<FakeSession | null>(null);

/** 지금 돌고 있는 시나리오의 대역. */
export function useFakeSession(): FakeSession {
  const session = use(FakeSessionContext);
  if (session === null) throw new Error('DevHost 아래에서 불러야 합니다');
  return session;
}

type State =
  | { readonly status: 'starting' }
  | { readonly status: 'running'; readonly session: FakeSession }
  | { readonly status: 'failed'; readonly error: unknown };

/** fake 모드의 앱 최상위. 시나리오를 바꾸면 화면과 저장한 값을 모두 버리고 처음부터 시작합니다. */
export function DevHost({
  initialScenarioId,
  readFixture,
  openDatabase,
  children,
}: {
  initialScenarioId: string;
  readFixture: ReadFixture;
  openDatabase: OpenDatabase;
  children: ReactNode;
}) {
  const [state, setState] = useState<State>({ status: 'starting' });
  // 같은 DB 파일을 쓰므로 앞 시나리오를 닫은 뒤에 다음 시나리오를 엽니다.
  const running = useRef<Promise<FakeSession | null>>(Promise.resolve(null));

  const start = useCallback(
    (scenarioId: string) => {
      running.current = running.current
        .then((session) => session?.close())
        .then(() => startFakeSession({ scenarioId, readFixture, openDatabase }))
        .then(
          (session) => {
            setState({ status: 'running', session });
            return session;
          },
          (error: unknown) => {
            setState({ status: 'failed', error });
            return null;
          },
        );
    },
    [readFixture, openDatabase],
  );

  const restart = useCallback(
    (scenarioId: string) => {
      setState({ status: 'starting' });
      start(scenarioId);
    },
    [start],
  );

  useEffect(() => {
    start(initialScenarioId);
  }, [start, initialScenarioId]);

  if (state.status === 'starting') return <Notice title="시나리오를 시작하는 중" />;
  if (state.status === 'failed') {
    return (
      <Notice title="시나리오를 시작하지 못했습니다" detail={String(state.error)}>
        <Pressable
          onPress={() => {
            restart(initialScenarioId);
          }}
        >
          <Text style={styles.retry}>처음 시나리오로 다시 시작</Text>
        </Pressable>
      </Notice>
    );
  }
  const { session } = state;
  return (
    <FakeSessionContext value={session}>
      {children}
      <ScenarioPicker
        currentId={session.scenario.id}
        readFixture={readFixture}
        onSelect={restart}
      />
    </FakeSessionContext>
  );
}

function Notice({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <View style={styles.notice}>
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
