import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';

import {
  MotionPrefsOverride,
  MotionPrefsProvider,
  useMotionPrefs,
} from '@/design/interaction/motion-prefs';

const Prefs = () => <Text testID="prefs">{JSON.stringify(useMotionPrefs())}</Text>;
const shown = () => JSON.parse(String(screen.getByTestId('prefs').props.children)) as unknown;

test('기기 설정을 읽고, 쓰는 중에 바꾼 것도 따릅니다', async () => {
  const listeners = new Map<string, (enabled: boolean) => void>();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled').mockResolvedValue(false);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((event: string, listener: (enabled: boolean) => void) => {
      listeners.set(event, listener);
      return { remove: () => listeners.delete(event) };
    });

  await render(
    <MotionPrefsProvider>
      <Prefs />
    </MotionPrefsProvider>,
  );
  expect(shown()).toEqual({ reduceMotion: true, reduceTransparency: false, lowEnd: false });

  await act(() => {
    listeners.get('reduceMotionChanged')?.(false);
    listeners.get('reduceTransparencyChanged')?.(true);
  });
  expect(shown()).toEqual({ reduceMotion: false, reduceTransparency: true, lowEnd: false });

  await screen.unmount();
  expect(listeners.size).toBe(0);
});

test('덮어쓴 값만 바뀌고 나머지는 위의 설정을 따릅니다', async () => {
  await render(
    <MotionPrefsOverride prefs={{ reduceMotion: true }}>
      <MotionPrefsOverride prefs={{ lowEnd: true }}>
        <Prefs />
      </MotionPrefsOverride>
    </MotionPrefsOverride>,
  );
  expect(shown()).toEqual({ reduceMotion: true, reduceTransparency: false, lowEnd: true });
});
