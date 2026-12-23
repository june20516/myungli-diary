import { AppState } from 'react-native';

/** 앱이 앞에 떠 입력을 받을 때까지 기다립니다. */
export function untilActive(): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      resolve();
    });
  });
}
