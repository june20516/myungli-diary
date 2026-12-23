import { act, render, screen } from '@testing-library/react-native';
import { AppState, type AppStateStatus, View } from 'react-native';

import { advanceTime, DesignHarness, setFontScale } from '../../support/design-harness';

import { TermToken } from '@/design/components/sentence/term-token';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { patterns, patternValues } from '@/design/interaction/patterns';
import { SurfaceActiveContext } from '@/design/interaction/surface-active';
import { fadedAtEdges, UnlockGlint, UnlockGlintScope } from '@/design/interaction/unlock-glint';
import { AppText } from '@/design/text/app-text';

type MeasureInWindow = (
  report: (x: number, y: number, width: number, height: number) => void,
) => void;

const HIDDEN = { includeHiddenElements: true };
const { interval } = patternValues.glint;
const { duration } = patterns.unlockGlint;
const bands = () => screen.queryAllByTestId('unlock-glint-band', HIDDEN).length;

const placeAt = (top: number) =>
  jest
    .spyOn(View.prototype as unknown as { measureInWindow: MeasureInWindow }, 'measureInWindow')
    .mockImplementation((report) => {
      report(20, top, 300, 24);
    });

let changeAppState: (state: AppStateStatus) => Promise<void>;

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  placeAt(100);
  const listeners = new Set<(state: AppStateStatus) => void>();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });
  changeAppState = (state) =>
    act(() => {
      listeners.forEach((listener) => {
        listener(state);
      });
    });
});
afterEach(() => {
  jest.useRealTimers();
});

const scene = ({
  isActive = true,
  prefs = {},
  ...scope
}: {
  isActive?: boolean;
  prefs?: Partial<MotionPrefs>;
  firstDelay?: number;
  once?: boolean;
  isEnabled?: boolean;
} = {}) => (
  <DesignHarness prefs={prefs}>
    <SurfaceActiveContext value={isActive}>
      <UnlockGlintScope {...scope}>
        <UnlockGlint>
          <AppText type="title">첫째</AppText>
        </UnlockGlint>
        <UnlockGlint>
          <AppText type="title">둘째</AppText>
        </UnlockGlint>
      </UnlockGlintScope>
    </SurfaceActiveContext>
  </DesignHarness>
);

test('나타난 직후 한 번, 그 뒤 앞 시작에서 10초마다 모두 함께 지나갑니다', async () => {
  await render(scene());
  await advanceTime(100);
  expect(bands()).toBe(2);
  await advanceTime(duration);
  expect(bands()).toBe(0);
  await advanceTime(interval - duration - 300);
  expect(bands()).toBe(0);
  await advanceTime(300);
  expect(bands()).toBe(2);
});

test('첫 기다림이 있으면 그 뒤에 처음 지나갑니다', async () => {
  await render(scene({ firstDelay: 500 }));
  await advanceTime(400);
  expect(bands()).toBe(0);
  await advanceTime(200);
  expect(bands()).toBe(2);
});

test('앱이 뒤로 가면 지나가던 띠까지 멈추고, 돌아오면 다음 10초에 지나갑니다', async () => {
  await render(scene());
  await advanceTime(500);
  await changeAppState('background');
  expect(bands()).toBe(0);
  await advanceTime(interval * 2);
  expect(bands()).toBe(0);
  await changeAppState('active');
  await advanceTime(interval - 200);
  expect(bands()).toBe(0);
  await advanceTime(400);
  expect(bands()).toBe(2);
});

test('화면이 덮이면 멈추고, 한 번도 지나가지 않았으면 첫 기다림부터 다시 셉니다', async () => {
  await render(scene({ isActive: false, firstDelay: 300 }));
  await advanceTime(interval);
  expect(bands()).toBe(0);
  await screen.rerender(scene({ firstDelay: 300 }));
  await advanceTime(400);
  expect(bands()).toBe(2);
});

test('꺼 두면 쉬고, 켜진 때부터 첫 기다림을 셉니다', async () => {
  await render(scene({ isEnabled: false, firstDelay: 300 }));
  await advanceTime(interval);
  expect(bands()).toBe(0);
  await screen.rerender(scene({ firstDelay: 300 }));
  await advanceTime(200);
  expect(bands()).toBe(0);
  await advanceTime(200);
  expect(bands()).toBe(2);
});

test('대상이 모두 화면 밖이면 쉬고, 들어오면 지나갑니다', async () => {
  placeAt(2000);
  await render(scene());
  await advanceTime(interval);
  expect(bands()).toBe(0);
  placeAt(100);
  await advanceTime(600);
  expect(bands()).toBe(2);
});

test('동작 줄이기면 지나가지 않습니다', async () => {
  await render(scene({ prefs: { reduceMotion: true } }));
  await advanceTime(interval);
  expect(bands()).toBe(0);
});

test('빠지면(시트 닫힘) 박자도 끝납니다', async () => {
  await render(scene());
  await advanceTime(duration + 200);
  await screen.unmount();
  const measure = placeAt(100);
  measure.mockClear();
  await advanceTime(interval * 2);
  expect(measure).not.toHaveBeenCalled();
});

test('구매 직후(once)에는 한 번만 지나가고, 덮여 있어도 지나갑니다(V135)', async () => {
  await render(scene({ once: true, isActive: false }));
  await advanceTime(100);
  expect(bands()).toBe(2);
  await advanceTime(interval * 2);
  expect(bands()).toBe(0);
});

test('띠는 용어 글자에만 들고 칩 바탕은 칠하지 않습니다', async () => {
  await render(
    <DesignHarness>
      <UnlockGlintScope>
        <UnlockGlint>
          <TermToken label="식신" onPress={() => undefined} />
        </UnlockGlint>
      </UnlockGlintScope>
    </DesignHarness>,
  );
  await advanceTime(100);
  const [drawn, shape] = screen
    .getAllByTestId('term-chip', HIDDEN)
    .map((chip) => (chip.props.style as { backgroundColor?: string }[])[1]?.backgroundColor);
  expect(drawn).toBeDefined();
  expect(shape).toBeUndefined();
});

test('띠 양 끝 20%는 같은 색의 투명으로 이어집니다', () => {
  const stops = [
    { color: '#112233', position: 0 },
    { color: '#445566', position: 1 },
  ];
  expect(fadedAtEdges({ angle: 90, stops }).stops).toEqual([
    { color: '#11223300', position: 0 },
    { color: '#112233', position: 0.2 },
    { color: '#445566', position: 0.8 },
    { color: '#44556600', position: 1 },
  ]);
});
