import { act } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { settleApp } from './scenario-app';

/** 앱을 띄우기 전에 불러 두면, 돌려준 함수로 기기 설정에 다녀온 것처럼 앱으로 돌아옵니다. */
export function mockAppResume(): () => Promise<void> {
  const listening = jest.spyOn(AppState, 'addEventListener');
  return async () => {
    await act(() => {
      for (const [event, listener] of listening.mock.calls) {
        if (event === 'change') listener('active');
      }
    });
    await settleApp();
  };
}
