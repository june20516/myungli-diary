import { createStore } from 'zustand/vanilla';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { signedInTokens } from '../../support/signed-in-tokens';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { startAccountLinker } from '@/shell/entry/account-linker';
import type { EntryStatus } from '@/shell/entry/entry-controller';

type Me = components['schemas']['Me'];

function setUp() {
  const entry = createStore<EntryStatus>(() => ({
    ...{ snapshot: null, error: null, isComputing: true },
  }));
  const tokens = signedInTokens();
  const reporter = new FakeCrashReporter();
  const setUser = jest.spyOn(reporter, 'setUser');
  const sdk = {
    logIn: jest.fn((_: string) => Promise.resolve()),
    logOut: jest.fn(() => Promise.resolve()),
  };
  const linker = startAccountLinker({ entry, tokens, sdks: [sdk], reporter });
  /** 진입 계산이 `accountId`의 내 정보로 끝납니다. */
  async function compute(accountId: string | null): Promise<void> {
    entry.setState({ isComputing: true });
    const me = accountId === null ? null : ({ accountId } as Me);
    entry.setState({
      snapshot: { entry: me ? 'ready' : 'signedOut', me, config: null },
      ...{ error: null, isComputing: false },
    });
    await settle();
  }
  return { entry, tokens, reporter, setUser, sdk, linker, compute };
}

async function settle(): Promise<void> {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
}

test('계정이 정해지면 한 번 잇고, 다른 계정이면 다시 잇습니다', async () => {
  const { sdk, setUser, compute } = setUp();
  await compute('a');
  await compute('a');
  expect(sdk.logIn.mock.calls).toEqual([['a']]);
  await compute('b');
  expect(sdk.logIn.mock.calls).toEqual([['a'], ['b']]);
  expect(setUser.mock.calls).toEqual([['a'], ['b']]);
});

test('로그아웃하면 끊고, 같은 계정으로 다시 로그인하면 다시 잇습니다', async () => {
  const { sdk, setUser, tokens, compute } = setUp();
  await compute('a');
  await tokens.signOut();
  await compute(null);
  expect(sdk.logOut).toHaveBeenCalledTimes(1);
  expect(setUser).toHaveBeenLastCalledWith(null);
  await compute('a');
  expect(sdk.logIn.mock.calls).toEqual([['a'], ['a']]);
});

test('로그아웃 상태로 계산이 끝난 것만으로는 끊지 않습니다', async () => {
  const { sdk, compute } = setUp();
  await compute('a');
  await compute(null);
  expect(sdk.logOut).not.toHaveBeenCalled();
});

test('다시 계산하는 동안이나 실패한 뒤의 앞 계정에는 잇지 않습니다', async () => {
  const { entry, sdk, linker } = setUp();
  const snapshot = { entry: 'ready' as const, me: { accountId: 'a' } as Me, config: null };
  entry.setState({ snapshot, isComputing: true });
  linker.retry();
  entry.setState({ error: new OfflineError(), isComputing: false });
  await settle();
  expect(sdk.logIn).not.toHaveBeenCalled();
});

test('잇지 못하면 보고하고, 다음 계산이나 앱으로 돌아올 때 다시 합니다', async () => {
  const { sdk, linker, reporter, compute } = setUp();
  sdk.logIn.mockRejectedValueOnce(new Error('x')).mockRejectedValueOnce(new Error('x'));
  await compute('a');
  expect(reporter.errors).toHaveLength(1);
  await compute('a');
  linker.retry();
  await settle();
  linker.retry();
  await settle();
  expect(sdk.logIn).toHaveBeenCalledTimes(3);
  expect(reporter.errors).toHaveLength(2);
});
