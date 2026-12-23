import type { ScreenId } from '@/core/ia/ia';
import type { PushMessaging } from '@/core/platform/push';

/** 시험이 토큰과 권한을 바꾸고 알림을 누르는 가짜. */
export class FakePush implements PushMessaging {
  currentToken: string | null = 't1';
  isGranted = true;
  initialScreen: ScreenId | null = null;
  deletedTokens = 0;
  private readonly refreshListeners = new Set<(token: string) => void>();
  private readonly openListeners = new Set<(screenId: ScreenId) => void>();

  /** 토큰을 바꾸고 알립니다. */
  refresh(token: string): void {
    this.currentToken = token;
    for (const listen of this.refreshListeners) listen(token);
  }
  /** 실행 중에 알림을 누릅니다. */
  tap(screenId: ScreenId): void {
    for (const listen of this.openListeners) listen(screenId);
  }

  requestPermission = () => Promise.resolve(this.isGranted);
  hasPermission = () => Promise.resolve(this.isGranted);
  token = () => Promise.resolve(this.currentToken);
  deleteToken = () => {
    this.deletedTokens += 1;
    this.currentToken = `renewed-${String(this.deletedTokens)}`;
    return Promise.resolve();
  };
  initialOpen = () => Promise.resolve(this.initialScreen);
  onTokenRefresh = (listener: (token: string) => void) => added(this.refreshListeners, listener);
  onOpen = (listener: (screenId: ScreenId) => void) => added(this.openListeners, listener);
}

function added<T>(listeners: Set<T>, listener: T): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
