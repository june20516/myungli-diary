import { act } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];

/** Android의 시스템 뒤로 가기를 흉내 냅니다. 렌더 전에 부릅니다. */
export function mockBackButton(): { press: () => Promise<boolean> } {
  let listeners: readonly BackListener[] = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
    listeners = [...listeners, listener];
    return {
      remove: () => {
        listeners = listeners.filter((other) => other !== listener);
      },
    };
  });
  return {
    /** 나중에 등록한 것부터 묻습니다. 받은 곳이 없으면(앱을 나감) false입니다. */
    press: async () => {
      let isHandled = false;
      await act(() => {
        isHandled = listeners
          .toReversed()
          .some((listen) => listen({} as Parameters<BackListener>[0]) === true);
      });
      return isHandled;
    },
  };
}
