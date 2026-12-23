import { tokenPair } from './fake-server';

import { TokenStore } from '@/core/api/token-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';

/** 로그인한 상태의 토큰. */
export function signedInTokens(): TokenStore {
  const tokens = new TokenStore(createMemorySecureStore());
  void tokens.save(tokenPair('access', 'refresh'));
  return tokens;
}
