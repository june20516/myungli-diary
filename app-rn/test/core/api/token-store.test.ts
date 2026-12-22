import { tokenPair } from '../../support/fake-server';

import { TokenStore } from '@/core/api/token-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';

test('저장이 실패하면 기존 토큰이 그대로 남습니다', async () => {
  const secure = createMemorySecureStore();
  const tokens = new TokenStore(secure);
  await tokens.save(tokenPair('old', 'refresh-old'));

  jest.spyOn(secure, 'write').mockRejectedValue(new Error('저장 실패'));

  await expect(tokens.save(tokenPair('new', 'refresh-new'))).rejects.toThrow('저장 실패');
  expect(tokens.accessToken).toBe('old');
  expect(await tokens.refreshToken()).toBe('refresh-old');
});

test('refresh token만 심으면 세션은 있고 access token은 없습니다', async () => {
  const tokens = new TokenStore(createMemorySecureStore());
  expect(await tokens.hasSession()).toBe(false);

  await tokens.seedRefreshToken('r');

  expect(await tokens.hasSession()).toBe(true);
  expect(tokens.accessToken).toBeNull();
});

test('로그아웃만 이벤트를 알리고, 구독을 끊으면 듣지 않습니다', async () => {
  const tokens = new TokenStore(createMemorySecureStore());
  const listener = jest.fn();
  const unsubscribe = tokens.subscribe(listener);

  await tokens.discardWithoutEvent();
  expect(listener).not.toHaveBeenCalled();
  await tokens.signOut();
  expect(listener).toHaveBeenCalledWith('signedOut');

  unsubscribe();
  await tokens.signOut();
  expect(listener).toHaveBeenCalledTimes(1);
});
