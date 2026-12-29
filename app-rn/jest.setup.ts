import type * as nodeCrypto from 'node:crypto';

import type * as reactNative from 'react-native';
import { setUpTests } from 'react-native-reanimated';

setUpTests();

// Node에는 네이티브 모듈이 없어 같은 일을 하는 Node 함수로 바꿉니다.
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual<typeof nodeCrypto>('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: (_: string, text: string) =>
      Promise.resolve(crypto.createHash('sha256').update(text).digest('hex')),
    getRandomBytes: (count: number) => new Uint8Array(crypto.randomBytes(count)),
    randomUUID: () => crypto.randomUUID(),
  };
});

// 시험에는 네이티브 스플래시가 없습니다.
jest.mock('expo-splash-screen');

// 시험에는 UI 스레드의 worklet 실행기가 없으므로 제스처를 거기에 잇지 않습니다.
jest.mock(
  'react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings',
  () => ({
    installUIRuntimeBindings: () => undefined,
  }),
);

// 네이티브 흐림 자리에는 보통 `View`를 둡니다. 움직이는 값을 받을 수 있어야 합니다.
jest.mock('./modules/target-blur', () => {
  const { View } = jest.requireActual<typeof reactNative>('react-native');
  return { TargetBlur: View, BackdropBlur: View, BackdropSource: View };
});

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

// 시험에는 키보드가 없습니다. 보이는 상태는 `useKeyboardState`를 바꿔 정합니다.
jest.mock('react-native-keyboard-controller', () =>
  jest.requireActual<object>('react-native-keyboard-controller/jest'),
);

// 시험은 네트워크에 나가지 않습니다. 필요한 응답은 시험이 직접 정합니다.
beforeEach(() => {
  jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input instanceof Request ? input.url : input;
    return Promise.reject(new Error(`시험에서 네트워크를 불렀습니다: ${url}`));
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});
