import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, ProblemError } from '@/core/api/app-error';
import { createAppQueryClient } from '@/core/query/query-client';
import type { SocialProvider } from '@/design/components/action/social-providers';
import { createLoginMethods } from '@/features/account/application/login-methods';
import { AppleWebFailed } from '@/features/auth/model/apple-web-return';
import type { ProviderProof } from '@/features/auth/model/provider-proof';
import { SocialSignInCancelled } from '@/features/auth/model/social-sdks';

const problem = (status: number, code: string) =>
  new ProblemError({ status, code, fieldErrors: [], traceId: '' });

/** 카카오만 연결한 계정의 화면이 목록을 보고 있는 상태. */
async function setUp() {
  const onServer: SocialProvider[] = ['kakao'];
  const links = {
    methods: jest.fn(() => Promise.resolve([...onServer])),
    link: jest.fn(({ provider }: ProviderProof) => {
      onServer.push(provider);
      return Promise.resolve([...onServer]);
    }),
    unlink: jest.fn((provider: SocialProvider) => {
      onServer.splice(onServer.indexOf(provider), 1);
      return Promise.resolve();
    }),
    preview: jest.fn(),
    merge: jest.fn(),
  };
  const authenticate = jest.fn((provider: SocialProvider) =>
    Promise.resolve({ provider, idToken: 'id', nonce: 'n' } as ProviderProof),
  );
  const reporter = new FakeCrashReporter();
  const client = createAppQueryClient(reporter);
  const methods = createLoginMethods({ links, authenticate, client, reporter });
  client.setQueryDefaults(methods.linked.queryKey, { gcTime: Infinity });
  await client.query(methods.linked);
  return {
    ...{ links, authenticate, reporter, methods },
    shown: () => client.getQueryData(methods.linked.queryKey),
  };
}

test('붙이면 응답의 목록을 보입니다', async () => {
  const { methods, links, shown } = await setUp();
  expect(await methods.link('line')).toBe('done');
  expect(shown()).toEqual(['kakao', 'line']);
  expect(links.methods).toHaveBeenCalledTimes(1);
});

test.each(['auth.identity_in_use', 'auth.provider_taken'])(
  '409 %s는 다른 계정에 연결된 수단이고 목록은 그대로입니다',
  async (code) => {
    const { methods, links, shown } = await setUp();
    links.link.mockRejectedValue(problem(409, code));
    expect(await methods.link('google')).toBe('inUse');
    expect(shown()).toEqual(['kakao']);
  },
);

test.each([
  ['제공자 토큰 거절', problem(401, 'auth.provider_token_invalid'), 0],
  ['오프라인', new OfflineError(), 0],
  ['예상 밖 오류', new Error('x'), 1],
])('붙이지 못하면 목록은 그대로입니다: %s', async (_, error, reports) => {
  const { methods, links, shown, reporter } = await setUp();
  links.link.mockRejectedValue(error);
  expect(await methods.link('google')).toBe('failed');
  expect(shown()).toEqual(['kakao']);
  expect(reporter.errors).toHaveLength(reports);
});

test.each([
  ['취소', new SocialSignInCancelled(), 0],
  ['Apple 웹 실패', new AppleWebFailed('stateMismatch'), 0],
  ['SDK 예외', new Error('sdk'), 1],
])('제공자가 실패하면 server를 부르지 않습니다: %s', async (_, error, reports) => {
  const { methods, links, authenticate, reporter } = await setUp();
  authenticate.mockRejectedValue(error);
  expect(await methods.link('apple')).toBe('failed');
  expect(links.link).not.toHaveBeenCalled();
  expect(reporter.errors).toHaveLength(reports);
});

test('떼면 목록을 다시 읽습니다', async () => {
  const { methods, links, shown } = await setUp();
  await methods.link('line');
  expect(await methods.unlink('kakao')).toBe(true);
  expect(links.unlink).toHaveBeenCalledWith('kakao');
  expect(shown()).toEqual(['line']);
});

test('다른 기기에서 이미 뗐으면 목록만 다시 읽습니다', async () => {
  const { methods, links, shown } = await setUp();
  links.unlink.mockRejectedValue(problem(404, 'auth.identity_not_found'));
  links.methods.mockResolvedValue(['google']);
  expect(await methods.unlink('kakao')).toBe(true);
  expect(shown()).toEqual(['google']);
});

test.each([
  ['마지막 수단', problem(409, 'auth.last_identity'), 0],
  ['예상 밖 오류', new Error('x'), 1],
])('떼지 못하면 목록은 그대로입니다: %s', async (_, error, reports) => {
  const { methods, links, shown, reporter } = await setUp();
  links.unlink.mockRejectedValue(error);
  expect(await methods.unlink('kakao')).toBe(false);
  expect(shown()).toEqual(['kakao']);
  expect(reporter.errors).toHaveLength(reports);
});
