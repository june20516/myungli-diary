import type { components } from '../gen/schema';

import { FakeProblem } from './fake-problem';

type Identity = components['schemas']['Identity'];

/**
 * 대역 서버의 로그인 수단 연결 목록(A84).
 *
 * 화면이 오류를 모두 볼 수 있게 제공자마다 결과를 정했습니다. Google은 다른 계정에 이미 연결돼 있고,
 * Apple은 합칠 계정이 없습니다. 나머지는 붙고 합쳐집니다.
 */
export function createFakeIdentityStore(seed: readonly Identity[], now: () => Date) {
  let items = [...seed];
  const isLinked = (provider: string) => items.some((item) => item.provider === provider);

  return {
    list: () => ({ items }),

    /** 새로 붙였으면 true, 이미 붙어 있으면 false입니다. */
    link(provider: string): boolean {
      if (isLinked(provider)) return false;
      if (provider === 'google') {
        throw new FakeProblem(
          409,
          'auth.identity_in_use',
          '그 인증 계정은 다른 계정에 연결돼 있습니다.',
        );
      }
      const linkedAt = now()
        .toISOString()
        .replace(/\.\d+Z$/, 'Z');
      items = [...items, { provider: provider as Identity['provider'], linkedAt }];
      return true;
    },

    unlink(provider: string): void {
      if (!isLinked(provider)) {
        throw new FakeProblem(
          404,
          'auth.identity_not_found',
          '이 계정에 그 로그인 수단이 없습니다.',
        );
      }
      if (items.length === 1) {
        throw new FakeProblem(409, 'auth.last_identity', '마지막 로그인 수단은 뗄 수 없습니다.');
      }
      items = items.filter((item) => item.provider !== provider);
    },

    /** 합치기 인증이 통과하지 못하면 던집니다. */
    checkMergeable(provider: unknown): void {
      if (typeof provider === 'string' && isLinked(provider)) {
        throw new FakeProblem(
          422,
          'merge.same_account',
          '이미 이 계정에 연결된 로그인 수단입니다.',
        );
      }
      if (provider === 'apple') {
        throw new FakeProblem(422, 'merge.no_account', '그 인증 계정에 연결된 계정이 없습니다.');
      }
    },
  };
}
