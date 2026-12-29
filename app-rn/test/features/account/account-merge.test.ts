import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, ProblemError, TimeoutError, UnexpectedError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import {
  createAccountMerge,
  IN_PROGRESS_DELAY,
  IN_PROGRESS_RETRIES,
} from '@/features/account/application/account-merge';
import { AppleWebFailed } from '@/features/auth/model/apple-web-return';
import type { ProviderProof } from '@/features/auth/model/provider-proof';
import { SocialSignInCancelled } from '@/features/auth/model/social-sdks';

type Schemas = components['schemas'];

const profile = { status: 'none' } as const;
const previewWith = (mergeToken: string): Schemas['MergePreview'] => ({
  mergeToken,
  expiresAt: '2026-10-13T00:10:00Z',
  summary: {
    ...{ diaries: 2, schedules: 1, dateRecords: 0, reactions: 0, overlapDays: 0 },
    addedDays: { adFree: 0 },
    ...{ current: profile, other: profile },
  },
});
const me = { accountId: 'a' } as Schemas['Me'];
const problem = (status: number, code: string) =>
  new ProblemError({ status, code, fieldErrors: [], traceId: '' });

function setUp() {
  const links = {
    preview: jest.fn((_: ProviderProof) => Promise.resolve(previewWith('t1'))),
    merge: jest.fn((_request: Schemas['MergeRequest'], _key: string) => Promise.resolve(me)),
  };
  const authenticate = jest.fn((provider: ProviderProof['provider']) =>
    Promise.resolve({ provider, idToken: 'id', nonce: 'n' } as ProviderProof),
  );
  const onMerged = jest.fn(() => Promise.resolve());
  const reporter = new FakeCrashReporter();
  let keys = 0;
  const merge = createAccountMerge({
    ...{ links, authenticate, onMerged, reporter },
    newKey: () => `key-${String(++keys)}`,
  });
  return {
    ...{ links, authenticate, onMerged, reporter, merge },
    state: () => merge.store.getState(),
    chooseAfterAuth: async (kind: 'current' | 'other' = 'other') => {
      expect(await merge.authenticate('line')).toBe('done');
      merge.choose(kind);
    },
    sentKeys: () => links.merge.mock.calls.map(([, key]) => key),
  };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('인증', () => {
  test('인증하는 동안 누른 제공자가 처리 중이고, 요약을 받으면 아무것도 고르지 않은 상태입니다', async () => {
    const { merge, links, state } = setUp();
    let answer: (preview: Schemas['MergePreview']) => void = () => undefined;
    links.preview.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const outcome = merge.authenticate('line');
    expect(state()).toEqual({ step: 'auth', busy: 'line' });
    expect(await merge.authenticate('google')).toBe('cancelled');
    await jest.advanceTimersByTimeAsync(0);
    expect(state()).toEqual({ step: 'loading' });
    answer(previewWith('t1'));
    expect(await outcome).toBe('done');
    expect(state()).toMatchObject({ step: 'choose', selected: null, isMerging: false });
    expect(links.preview).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['같은 계정', problem(422, 'merge.same_account'), 'sameAccount'],
    ['계정 없음', problem(422, 'merge.no_account'), 'noAccount'],
    ['제공자 토큰 거절', problem(401, 'auth.provider_token_invalid'), 'failed'],
    ['오프라인', new OfflineError(), 'failed'],
  ])('요약을 받지 못하면 인증 단계로 돌아갑니다: %s', async (_, error, outcome) => {
    const { merge, links, state, reporter } = setUp();
    links.preview.mockRejectedValue(error);
    expect(await merge.authenticate('line')).toBe(outcome);
    expect(state()).toEqual({ step: 'auth', busy: null });
    expect(reporter.errors).toHaveLength(0);
  });

  test.each([
    ['취소', new SocialSignInCancelled(), 'cancelled', 0],
    ['Apple 웹 취소', new AppleWebFailed('userCancelled'), 'cancelled', 0],
    ['그 밖의 Apple 웹 실패', new AppleWebFailed('stateMismatch'), 'failed', 0],
    ['SDK 예외', new Error('sdk'), 'failed', 1],
  ])('제공자가 실패하면 server를 부르지 않습니다: %s', async (_, error, outcome, reports) => {
    const { merge, authenticate, links, reporter } = setUp();
    authenticate.mockRejectedValue(error);
    expect(await merge.authenticate('apple')).toBe(outcome);
    expect(links.preview).not.toHaveBeenCalled();
    expect(reporter.errors).toHaveLength(reports);
  });
});

describe('합치기', () => {
  test('고르기 전에는 보내지 않습니다', async () => {
    const { merge, links } = setUp();
    await merge.authenticate('line');
    expect(await merge.merge()).toBe('failed');
    expect(links.merge).not.toHaveBeenCalled();
  });

  test('고른 프로필과 토큰을 보내고, 받은 내 정보를 넘깁니다', async () => {
    const { merge, links, onMerged, chooseAfterAuth } = setUp();
    await chooseAfterAuth('current');
    expect(await merge.merge()).toBe('done');
    expect(links.merge).toHaveBeenCalledWith({ mergeToken: 't1', profile: 'current' }, 'key-1');
    expect(onMerged).toHaveBeenCalledWith(me);
  });

  test('요청 키는 토큰과 고른 프로필마다 하나입니다', async () => {
    const { merge, links, chooseAfterAuth, sentKeys } = setUp();
    links.merge.mockRejectedValue(problem(500, 'internal'));
    await chooseAfterAuth('other');
    await merge.merge();
    await merge.merge();
    merge.choose('current');
    await merge.merge();
    merge.choose('other');
    await merge.merge();
    expect(sentKeys()).toEqual(['key-1', 'key-1', 'key-2', 'key-1']);
  });

  test('토큰이 바뀌면 같은 프로필이어도 새 키입니다', async () => {
    const { merge, links, chooseAfterAuth, sentKeys } = setUp();
    links.merge.mockRejectedValue(problem(422, 'merge.token_invalid'));
    await chooseAfterAuth();
    await merge.merge();
    links.preview.mockResolvedValue(previewWith('t2'));
    await chooseAfterAuth();
    await merge.merge();
    expect(sentKeys()).toEqual(['key-1', 'key-2']);
  });

  test('앞 요청을 처리하는 중이면 1초 뒤 같은 키로 다시 보냅니다', async () => {
    const { merge, links, chooseAfterAuth, sentKeys } = setUp();
    links.merge.mockRejectedValueOnce(problem(409, 'idempotency.in_progress'));
    await chooseAfterAuth();
    const outcome = merge.merge();
    await jest.advanceTimersByTimeAsync(IN_PROGRESS_DELAY - 1);
    expect(sentKeys()).toEqual(['key-1']);
    await jest.advanceTimersByTimeAsync(1);
    expect(await outcome).toBe('done');
    expect(sentKeys()).toEqual(['key-1', 'key-1']);
  });

  test('다섯 번 다시 보낸 뒤에도 처리 중이면 실패이고 고른 것은 남습니다', async () => {
    const { merge, links, chooseAfterAuth, state } = setUp();
    links.merge.mockRejectedValue(problem(409, 'idempotency.in_progress'));
    await chooseAfterAuth();
    const outcome = merge.merge();
    await jest.advanceTimersByTimeAsync(IN_PROGRESS_DELAY * IN_PROGRESS_RETRIES);
    expect(await outcome).toBe('failed');
    expect(links.merge).toHaveBeenCalledTimes(1 + IN_PROGRESS_RETRIES);
    expect(state()).toMatchObject({ selected: 'other', isMerging: false });
  });

  test.each([new OfflineError(), new TimeoutError()])(
    '답을 받지 못하면 같은 키로 한 번만 다시 보냅니다: $name',
    async (lost) => {
      const { merge, links, chooseAfterAuth, sentKeys } = setUp();
      links.merge.mockRejectedValueOnce(lost);
      await chooseAfterAuth();
      expect(await merge.merge()).toBe('done');
      expect(sentKeys()).toEqual(['key-1', 'key-1']);
    },
  );

  test('다시 보낸 것도 답이 없으면 더 보내지 않습니다', async () => {
    const { merge, links, chooseAfterAuth } = setUp();
    links.merge.mockRejectedValue(new OfflineError());
    await chooseAfterAuth();
    expect(await merge.merge()).toBe('failed');
    expect(links.merge).toHaveBeenCalledTimes(2);
  });

  test.each([
    ['첫 요청', []],
    ['다시 보낸 요청', [new TimeoutError()]],
  ])('%s의 토큰이 끝났으면 인증부터 다시 합니다', async (_, before) => {
    const { merge, links, chooseAfterAuth, state, onMerged } = setUp();
    for (const error of before) links.merge.mockRejectedValueOnce(error);
    links.merge.mockRejectedValueOnce(problem(422, 'merge.token_invalid'));
    await chooseAfterAuth();
    expect(await merge.merge()).toBe('tokenInvalid');
    expect(state()).toEqual({ step: 'auth', busy: null });
    expect(onMerged).not.toHaveBeenCalled();
  });

  test('합치는 동안에는 다시 합치거나 고를 수 없습니다', async () => {
    const { merge, links, chooseAfterAuth, state } = setUp();
    let answer: (merged: Schemas['Me']) => void = () => undefined;
    links.merge.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    await chooseAfterAuth();
    const outcome = merge.merge();
    expect(state()).toMatchObject({ isMerging: true });
    merge.choose('current');
    expect(state()).toMatchObject({ selected: 'other' });
    expect(await merge.merge()).toBe('failed');
    answer(me);
    expect(await outcome).toBe('done');
    expect(links.merge).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['server 오류', new UnexpectedError(new Error('x'), 500), 0],
    ['예상 밖 오류', new Error('x'), 1],
  ])('그 밖의 실패는 고른 것을 두고 알립니다: %s', async (_, error, reports) => {
    const { merge, links, chooseAfterAuth, state, onMerged, reporter } = setUp();
    links.merge.mockRejectedValue(error);
    await chooseAfterAuth();
    expect(await merge.merge()).toBe('failed');
    expect(state()).toMatchObject({ step: 'choose', selected: 'other', isMerging: false });
    expect(onMerged).not.toHaveBeenCalled();
    expect(reporter.errors).toHaveLength(reports);
  });
});
