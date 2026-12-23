import type * as localization from 'expo-localization';
import { getLocales } from 'expo-localization';
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import { mockBackButton } from '../support/back-button';
import { advanceTime } from '../support/design-harness';
import { startApp } from '../support/router-harness';

import { useSurfaceActive } from '@/design/interaction/surface-active';
import { useTabReselect } from '@/shell/tab-reselect';

// Expo Router의 시험 도구는 reanimated를 움직이지 않는 가짜로 바꿉니다. 이 저장소의 설정(`jest.setup.ts`)을 씁니다.
jest.mock('expo-router/build/testing-library/mocks', () => ({}));

jest.mock('expo-localization', () => {
  const actual = jest.requireActual<typeof localization>('expo-localization');
  return { ...actual, getLocales: jest.fn(actual.getLocales) };
});

const PAGE_TRANSITION = 400;

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
  await advanceTime(PAGE_TRANSITION);
}

let back: ReturnType<typeof mockBackButton>;
beforeEach(() => {
  jest.useFakeTimers();
  back = mockBackButton();
  const [locale] = getLocales();
  jest.mocked(getLocales).mockReturnValue([{ ...locale, languageCode: 'ko' }]);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('진입', () => {
  test.each([
    [null, '/launch'],
    ['signedOut', '/welcome'],
    ['ready', '/today'],
  ] as const)('%s이면 %s에서 시작합니다', async (state, location) => {
    const app = await startApp(state);
    expect(app.location()).toBe(location);
    expect(screen.getByTestId(location.slice(1))).toBeTruthy();
  });

  test.each(['/calendar', '/onboard-call?mode=edit'])(
    '계산 전에 연 %s은 기억했다가 ready가 되면 엽니다',
    async (location) => {
      const app = await startApp(null);
      await app.open(location);
      expect(app.location()).toBe('/launch');
      await app.enter('ready');
      expect(app.location()).toBe(location);
    },
  );

  test('기억한 목적지가 갈래에서 허용되지 않으면 첫 화면을 엽니다', async () => {
    const app = await startApp(null);
    await app.open('/today');
    await app.enter('signedOut');
    expect(app.location()).toBe('/welcome');
    // 한 번 쓴 목적지는 버립니다.
    await app.enter('ready');
    expect(app.location()).toBe('/today');
  });

  test('갈래가 바뀌면 쌓인 화면을 걷고 첫 화면을 엽니다', async () => {
    const app = await startApp('ready');
    await press('today.exit.diary-view');
    expect(app.location()).toBe('/diary-view');
    await app.enter('signedOut');
    expect(app.location()).toBe('/welcome');
    expect(screen.queryByTestId('today', { includeHiddenElements: true })).toBeNull();
  });

  test('로그인이 프로필을 저장하는 동안은 화면을 옮기지 않습니다(A79)', async () => {
    const app = await startApp('signedOut');
    await app.open('/login');
    await app.enter('profileRequired', { isLoginCompleting: true });
    expect(app.location()).toBe('/login');
    await app.enter('profileRequired');
    expect(app.location()).toBe('/onboard-call');
  });
});

describe('로그인하지 않고 연 회원 화면', () => {
  test('만들지 않고 돌려보냅니다', async () => {
    const made: string[] = [];
    const recording = (id: string) =>
      function Screen() {
        made.push(id);
        return <Text testID={id}>{id}</Text>;
      };
    const app = await startApp('signedOut', {
      routes: { settings: recording('settings'), '(tabs)/today': recording('today') },
    });
    await app.push('/settings');
    await app.push('/today');
    expect(app.location()).toBe('/welcome');
    expect(made).toEqual([]);
    await app.enter('ready');
    expect(made).toContain('today');
  });

  test('보던 화면은 로그아웃하는 순간 비지 않고 다음 화면이 덮습니다', async () => {
    const app = await startApp('ready');
    await app.enter('signedOut', {}, { until: 0 });
    expect(screen.getByTestId('today', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('알림에서 연 목적지', () => {
  test('쌓인 화면을 걷고 엽니다', async () => {
    const app = await startApp('ready');
    await press('today.exit.diary-view');
    await app.open('/calendar');
    expect(app.location()).toBe('/calendar');
    expect(screen.queryByTestId('diary-view', { includeHiddenElements: true })).toBeNull();
  });

  test.each(['/welcome', '/auth/apple', '/no-such-screen'])(
    '열 수 없는 %s은 첫 화면으로 보냅니다',
    async (location) => {
      const app = await startApp('ready');
      await app.open(location);
      expect(app.location()).toBe('/today');
    },
  );
});

describe('탭', () => {
  test('네 탭을 오가고, 하단 틀은 그대로 있습니다', async () => {
    const app = await startApp('ready');
    for (const [name, root] of [
      ['달력', 'calendar'],
      ['일기', 'diary-list'],
      ['나', 'my-saju'],
      ['오늘', 'today'],
    ] as const) {
      await fireEvent.press(screen.getByRole('tab', { name }));
      await advanceTime(PAGE_TRANSITION);
      expect(app.location()).toBe(`/${root}`);
      expect(screen.getByTestId(root)).toBeTruthy();
      expect(screen.getByRole('tab', { name, selected: true })).toBeTruthy();
    }
  });

  test('보고 있는 탭을 다시 누를 때마다 그 탭의 첫 화면에만 알립니다(V104, V127)', async () => {
    const heard: string[] = [];
    const listening = (root: 'today' | 'calendar') =>
      function Screen() {
        useTabReselect(root, () => heard.push(root));
        return <Text testID={root}>{root}</Text>;
      };
    await startApp('ready', {
      routes: { '(tabs)/today': listening('today'), '(tabs)/calendar': listening('calendar') },
    });
    const calendar = () => screen.getByRole('tab', { name: '달력' });
    await fireEvent.press(calendar());
    await advanceTime(PAGE_TRANSITION);
    expect(heard).toEqual([]);
    await fireEvent.press(calendar());
    await fireEvent.press(calendar());
    expect(heard).toEqual(['calendar', 'calendar']);
  });

  test('다른 탭에서 시스템 뒤로 가기를 누르면 첫 탭으로 가지 않습니다', async () => {
    const app = await startApp('ready');
    await fireEvent.press(screen.getByRole('tab', { name: '달력' }));
    await advanceTime(PAGE_TRANSITION);
    expect(await back.press()).toBe(false);
    expect(app.location()).toBe('/calendar');
  });
});

test('위에 화면이나 시트가 덮이면 아래 화면의 되풀이 움직임이 멈춥니다(#1815)', async () => {
  function Today() {
    return <Text testID="motion">{useSurfaceActive() ? '움직임' : '멈춤'}</Text>;
  }
  const app = await startApp('ready', { routes: { '(tabs)/today': Today } });
  const motion = () =>
    screen.getByTestId('motion', { includeHiddenElements: true }).props.children as string;
  expect(motion()).toBe('움직임');
  await app.push('/settings');
  expect(motion()).toBe('멈춤');
  await back.press();
  await advanceTime(PAGE_TRANSITION);
  expect(motion()).toBe('움직임');
});

test('화면을 쌓고 시스템 뒤로 가기로 돌아옵니다', async () => {
  const app = await startApp('ready');
  await press('today.exit.diary-view');
  expect(screen.getByTestId('diary-view')).toBeTruthy();
  await back.press();
  await advanceTime(PAGE_TRANSITION);
  expect(app.location()).toBe('/today');
});

test('시트 위에 연 화면에서 뒤로 가도 시트는 남습니다(#1821)', async () => {
  const app = await startApp('ready');
  await press('today.exit.explain-sheet');
  await press('explain-sheet.exit.tag-diary');
  expect(app.location()).toMatch(/^\/tag-diary/);
  await back.press();
  await advanceTime(PAGE_TRANSITION);
  expect(app.location()).toBe('/today');
  expect(screen.getByTestId('explain-sheet.exit.tag-diary')).toBeTruthy();
});

test('화면이 바뀔 때마다 화면 id만 한 번씩 흔적으로 남깁니다(D64 ②)', async () => {
  const app = await startApp('ready');
  await app.open('/diary-view?id=secret');
  await app.open('/diary-view?id=other');
  await app.open('/calendar');
  expect(app.reporter.breadcrumbs).toEqual(['launch', 'today', 'diary-view', 'calendar']);
});

test('화면을 그리다 난 오류는 오류 화면으로 막고 보고하며, 다시 시도하면 되살아납니다(AQ7-R3)', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  let isBroken = true;
  function Settings() {
    if (isBroken) throw new TypeError('어긋난 값');
    return <Text testID="settings">설정</Text>;
  }
  const app = await startApp('ready', { routes: { settings: Settings } });
  await app.open('/settings');
  expect(screen.queryByTestId('settings')).toBeNull();
  expect(app.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  isBroken = false;
  await fireEvent.press(screen.getByRole('button'));
  await advanceTime(PAGE_TRANSITION);
  expect(screen.getByTestId('settings')).toBeTruthy();
});
