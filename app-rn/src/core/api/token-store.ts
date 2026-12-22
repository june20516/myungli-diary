import { SECURE_KEYS, type SecureStore } from '../storage/secure-store';

import type { components } from './gen/schema';

type TokenPair = components['schemas']['TokenPair'];

/**
 * 인증 상태의 변화.
 *
 * - `signedOut`: 로그아웃됐습니다(refresh 거부, `getMe` 401, 계정 삭제, 자발적 로그아웃).
 *   로컬 정리, 외부 SDK 연결 해제, 진입 재계산이 듣습니다.
 * - `consentRequired`: 약관 동의가 필요합니다. 토큰은 그대로입니다.
 */
export type AuthEvent = 'signedOut' | 'consentRequired';

const REFRESH_KEY = SECURE_KEYS.refreshToken;

/** 토큰 보관소. access token은 메모리에만, refresh token은 보안 저장소에 둡니다. */
export class TokenStore {
  readonly #secureStore: SecureStore;
  readonly #listeners = new Set<(event: AuthEvent) => void>();
  #accessToken: string | null = null;

  constructor(secureStore: SecureStore) {
    this.#secureStore = secureStore;
  }

  get accessToken(): string | null {
    return this.#accessToken;
  }

  /** 저장된 refresh token. 없으면 null입니다. */
  refreshToken(): Promise<string | null> {
    return this.#secureStore.read(REFRESH_KEY);
  }

  /** 남은 토큰이 있는지. */
  async hasSession(): Promise<boolean> {
    return this.#accessToken !== null || (await this.refreshToken()) !== null;
  }

  /** 인증 이벤트를 듣습니다. 돌려준 함수를 부르면 그만 듣습니다. */
  subscribe(listener: (event: AuthEvent) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  async save(pair: Pick<TokenPair, 'accessToken' | 'refreshToken'>): Promise<void> {
    // 저장이 실패하면 메모리도 바꾸지 않아 옛 토큰과 새 토큰이 섞이지 않습니다.
    await this.#secureStore.write(REFRESH_KEY, pair.refreshToken);
    this.#accessToken = pair.accessToken;
  }

  /** refresh token만 심어, 앱을 다시 실행한 직후와 같게 합니다. fake 모드의 시작이 씁니다. */
  async seedRefreshToken(refreshToken: string): Promise<void> {
    this.#accessToken = null;
    await this.#secureStore.write(REFRESH_KEY, refreshToken);
  }

  /**
   * 이벤트 없이 토큰을 지웁니다. 로그아웃이 아닙니다.
   *
   * 정리할 로컬 데이터가 없을 때만 씁니다(다시 설치된 앱에서 이전 설치의 토큰을 버릴 때, fake 모드의 시작).
   * 로그아웃은 어떤 경로든 `signOut`을 거쳐야 로컬 정리가 돕니다.
   */
  async discardWithoutEvent(): Promise<void> {
    this.#accessToken = null;
    await this.#secureStore.delete(REFRESH_KEY);
  }

  /** 토큰을 지우고 `signedOut`을 알립니다. 모든 로그아웃이 여기를 거칩니다. */
  async signOut(): Promise<void> {
    await this.discardWithoutEvent();
    this.#notify('signedOut');
  }

  notifyConsentRequired(): void {
    this.#notify('consentRequired');
  }

  #notify(event: AuthEvent): void {
    for (const listener of this.#listeners) listener(event);
  }
}
