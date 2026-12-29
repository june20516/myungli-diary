import { act, fireEvent, screen, within } from 'expo-router/testing-library';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { Clock } from '@/core/clock/clock';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const TODAY = '2026-10-13';
const OCTOBER = '/v1/calendar/2026/10';
const NOVEMBER = '/v1/calendar/2026/11';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

type Answer = (path: string) => Response | null | Promise<Response | null>;

/** 달력 탭을 엽니다. `network.answer`가 답을 주면 그것으로 답합니다. */
async function openCalendar({
  scenario = 'member',
  clock,
  answer = () => null,
}: { scenario?: string; clock?: Clock; answer?: Answer } = {}) {
  const requests: URL[] = [];
  const network = {
    answer,
    requests,
    offline: () => {
      network.answer = () => Promise.reject(new OfflineError());
    },
    online: () => {
      network.answer = () => null;
    },
    pathsOf: (path: string) => requests.filter(({ pathname }) => pathname === path),
  };
  const app = await openScenario(scenario, (server) => ({
    device: KOREAN_DEVICE,
    ...(clock && { clock }),
    send: async (request) => {
      requests.push(new URL(request.url));
      return (await network.answer(pathOfRequest(request))) ?? server.send(request);
    },
  }));
  await openTab('달력');
  return { ...app, network };
}

/** 놓아주면 대역 server가 답합니다. */
function holdAnswer() {
  let resolve: (answer: null) => void = () => undefined;
  const held = new Promise<null>((settle) => {
    resolve = settle;
  });
  return {
    held,
    release: () => {
      resolve(null);
    },
  };
}

const openTab = async (name: string) => {
  await fireEvent.press(within(screen.getByTestId('bottom-bar')).getByLabelText(name));
  await settleApp();
};

/** 서울 현지 시각 `wall`에서 시작해 시험의 가짜 시계와 함께 흐르는 시계. */
function clockFrom(wall: string): Clock {
  const offset = Date.parse(`${wall}:00+09:00`) - Date.now();
  return { now: () => new Date(Date.now() + offset), advances: true };
}
const MINUTE = 60_000;

const calendar = () => within(screen.getByTestId('calendar'));
const cell = (date: string) => within(calendar().getByTestId(`day-${date}`)).getByRole('cell');
const labelOf = (date: string) => cell(date).props.accessibilityLabel as string;
const isSelected = (date: string) =>
  (cell(date).props.accessibilityState as { selected: boolean }).selected;
const pick = async (date: string) => {
  await fireEvent.press(cell(date));
  await settleApp();
};
const move = async (name: string) => {
  await fireEvent.press(calendar().getByLabelText(name));
  await settleApp();
};
const next = () => move(ko.calendarNextMonth);
const previous = () => move(ko.calendarPrevMonth);
const isBannerShown = () => calendar().queryByText(ko.noticeOffline) !== null;
const isLoading = () => calendar().queryAllByTestId('day-bones').length > 0;
const retry = () => fireEvent.press(calendar().getByText(ko.actionRetry));
const goBack = async () => {
  await back.press();
  await settleApp();
};

test('오늘이 든 달과 오늘을 보이고, 칸에 길흉, 음력, 절기, 일기, 일정을 담습니다', async () => {
  covers({ decisions: ['D18', 'D48'] });
  await openCalendar();
  expectAppBarTitle('calendar', ko.calendarBarTitle);
  expect(calendar().getByText('2026년 10월')).toBeTruthy();
  expect(isSelected(TODAY)).toBe(true);
  expect(labelOf(TODAY)).toBe('10월 13일 화요일, 음력 9월 3일, 잘 풀리는 날, 일정 3개, 오늘');
  expect(labelOf('2026-10-20')).toContain('일정 1개');
  expect(within(cell('2026-10-11')).getByText('9.1')).toBeTruthy();
  expect(within(cell('2026-10-08')).getByText('한로')).toBeTruthy();
  expect(labelOf('2026-10-08')).toContain(ko.dayCellDiaryWritten);
  expect(calendar().getByTestId('calendar.legend.body')).toBeTruthy();
  expect(isBannerShown()).toBe(false);
  expect(isLoading()).toBe(false);
});

test('날짜를 누르면 그날을 고르고 그날 시트를 엽니다', async () => {
  covers({ exits: ['calendar>day-sheet'] });
  await openCalendar();
  await pick('2026-10-20');
  expect(within(screen.getByTestId('day-sheet')).getByLabelText(/^10월 20일 화요일/)).toBeTruthy();
  await goBack();
  expect(screen.queryByTestId('day-sheet')).toBeNull();
  expect([isSelected('2026-10-20'), isSelected(TODAY)]).toEqual([true, false]);
});

test('범례 아래 입구가 색 규칙 시트를 엽니다', async () => {
  covers({ exits: ['calendar>color-rule-sheet'] });
  await openCalendar();
  await press('calendar.legend.rule-link');
  const sheet = within(screen.getByTestId('color-rule-sheet'));
  expect(sheet.getByText(ko.colorRuleSheetSheetTitle)).toBeTruthy();
  expect(sheet.getAllByTestId('score-row')).toHaveLength(7);
});

test('일정 추가는 고른 날의 새 일정을 엽니다', async () => {
  covers({ exits: ['calendar>event-edit'] });
  await openCalendar();
  const add = async () => {
    await fireEvent.press(calendar().getByLabelText(ko.daySheetEventAdd));
    await settleApp();
  };
  await add();
  expect(screen).toHavePathnameWithParams('/event-edit?date=2026-10-13');
  await goBack();
  await pick('2026-10-21');
  await goBack();
  await add();
  expect(screen).toHavePathnameWithParams('/event-edit?date=2026-10-21');
});

test('달력 탭을 다시 누르면 오늘로 돌아가고 시트는 열지 않습니다(V127)', async () => {
  await openCalendar();
  await pick('2026-10-20');
  await goBack();
  await next();
  await openTab('달력');
  expect(calendar().getByText('2026년 10월')).toBeTruthy();
  expect(isSelected(TODAY)).toBe(true);
  expect(screen.queryByTestId('day-sheet')).toBeNull();
});

describe('달 받기', () => {
  test('앞뒤 달을 미리 받고, 달을 넘기면 그 달의 앞뒤를 받습니다', async () => {
    const { network } = await openCalendar();
    for (const path of ['/v1/calendar/2026/9', OCTOBER, NOVEMBER]) {
      expect(network.pathsOf(path)).toHaveLength(1);
    }
    await next();
    expect(calendar().getByText('2026년 11월')).toBeTruthy();
    expect(labelOf('2026-11-02')).toMatch(/음력/);
    expect(network.pathsOf(NOVEMBER)).toHaveLength(1);
    expect(network.pathsOf('/v1/calendar/2026/12')).toHaveLength(1);
  });

  test('미리 받지 못한 달은 알리지 않고, 그 달을 열 때 다시 받습니다', async () => {
    const { network, reporter } = await openCalendar({
      answer: (path) => (path === NOVEMBER ? problemResponse(500, 'internal') : null),
    });
    expect(calendar().queryByText(ko.actionRetry)).toBeNull();
    network.online();
    await next();
    expect(labelOf('2026-11-02')).toMatch(/음력/);
    expect(reporter.errors).toEqual([]);
  });

  test('받는 동안 뼈를 보이고 날짜는 그대로 고를 수 있습니다', async () => {
    covers({ states: ['calendar:loading'] });
    const { held, release } = holdAnswer();
    await openCalendar({
      answer: (path) => (path === OCTOBER ? held : null),
    });
    expect(isLoading()).toBe(true);
    expect(labelOf(TODAY)).toBe('10월 13일 화요일, 일정 3개, 오늘');
    await act(release);
    await settleApp();
    expect(isLoading()).toBe(false);
    expect(labelOf(TODAY)).toContain('잘 풀리는 날');
  });

  test('빨리 넘겼다 돌아오면 늦게 온 다른 달이 보이는 달을 덮지 않습니다', async () => {
    const { held, release } = holdAnswer();
    await openCalendar({
      answer: (path) => (path === NOVEMBER ? held : null),
    });
    await fireEvent.press(calendar().getByLabelText(ko.calendarNextMonth));
    await advanceTime(50);
    await fireEvent.press(calendar().getByLabelText(ko.calendarPrevMonth));
    await act(release);
    await settleApp();
    expect(calendar().getByText('2026년 10월')).toBeTruthy();
    expect(labelOf(TODAY)).toContain('잘 풀리는 날');
  });
});

describe('받지 못하면', () => {
  test('격자 위에 오류를 보이고 다시 받습니다. 격자와 범례는 그대로입니다', async () => {
    covers({ states: ['calendar:error'] });
    const { network } = await openCalendar({ scenario: 'calendar-error' });
    expect(labelOf(TODAY)).toBe('10월 13일 화요일, 일정 3개, 오늘');
    expect(calendar().getByTestId('calendar.legend.rule-link')).toBeTruthy();
    const before = network.pathsOf(OCTOBER).length;
    await retry();
    await settleApp();
    expect(network.pathsOf(OCTOBER)).toHaveLength(before + 1);
    expect(calendar().getByText(ko.actionRetry)).toBeTruthy();
  });

  test('받아 둔 달은 배너와 함께, 받은 적 없는 달은 오류로 보입니다', async () => {
    covers({ states: ['calendar:offline'] });
    const { network } = await openCalendar();
    network.offline();
    await next();
    expect(labelOf('2026-11-02')).toMatch(/음력/);
    expect(isBannerShown()).toBe(true);
    await next();
    expect(calendar().getByText('2026년 12월')).toBeTruthy();
    expect(calendar().getByText(ko.errorOffline)).toBeTruthy();
    expect(isBannerShown()).toBe(false);
    // 돌아온 달에서는 오류로 남은 일정을 다시 받습니다.
    network.online();
    await previous();
    expect(isBannerShown()).toBe(false);
  });

  test('다른 탭에 다녀오면 오류로 남은 일정을 다시 받아 배너가 걷힙니다', async () => {
    const { network } = await openCalendar();
    network.offline();
    await next();
    await openTab('오늘');
    network.online();
    const before = network.pathsOf('/v1/schedules').length;
    await openTab('달력');
    const asked = network.pathsOf('/v1/schedules').slice(before);
    expect(asked.map(({ searchParams }) => searchParams.get('from'))).toEqual(['2026-11-01']);
    expect(isBannerShown()).toBe(false);
  });

  test('연결이 돌아온 뒤 다시 시도하면 길흉, 일정, 일기가 다 보입니다', async () => {
    const { network } = await openCalendar({
      answer: (path) =>
        /calendar|schedules|diaries/.test(path) ? Promise.reject(new OfflineError()) : null,
    });
    expect(calendar().getByText(ko.errorOffline)).toBeTruthy();
    network.online();
    await retry();
    await settleApp();
    expect(calendar().queryByText(ko.errorOffline)).toBeNull();
    expect(isBannerShown()).toBe(false);
    expect(labelOf(TODAY)).toContain('잘 풀리는 날, 일정 3개');
    expect(labelOf('2026-10-12')).toContain(ko.dayCellDiaryWritten);
  });

  test('다시 시도하면 바로 뼈를 보이고, 곧바로 실패해도 잠시 붙잡습니다(A126 ①)', async () => {
    const { network } = await openCalendar({ scenario: 'calendar-error' });
    network.offline();
    await retry();
    await advanceTime(1);
    expect(isLoading()).toBe(true);
    expect(calendar().queryByText(ko.actionRetry)).toBeNull();
    await settleApp();
    expect(isLoading()).toBe(false);
    expect(calendar().getByText(ko.actionRetry)).toBeTruthy();
  });

  test('범위 밖이라는 답이면 다시 시도 없이 안내만 합니다(A44)', async () => {
    await openCalendar({
      answer: (path) => (path === OCTOBER ? problemResponse(422, 'date.out_of_range') : null),
    });
    expect(calendar().getByText(ko.errorDateOutOfRange)).toBeTruthy();
    expect(calendar().queryByText(ko.actionRetry)).toBeNull();
    expect(cell(TODAY)).toBeTruthy();
  });
});

describe('달력의 끝', () => {
  const rangesOf = ({ network }: Awaited<ReturnType<typeof openCalendar>>) =>
    ['/v1/schedules', '/v1/diaries'].map((path) => {
      const query = network
        .pathsOf(path)
        .map(({ searchParams }) => [searchParams.get('from'), searchParams.get('to')]);
      return query.filter(([from, to]) => from !== to).at(-1);
    });

  test('2099년 12월에서 멈추고 일정과 일기는 12월 31일까지만 묻습니다(D41)', async () => {
    const app = await openCalendar({ clock: clockFrom('2099-12-15T12:00') });
    await fireEvent.press(calendar().getByLabelText(ko.calendarNextMonth));
    await settleApp();
    expect(calendar().getByText('2099년 12월')).toBeTruthy();
    expect(rangesOf(app)).toEqual([
      ['2099-11-29', '2099-12-31'],
      ['2099-11-29', '2099-12-31'],
    ]);
  });

  test('1900년 2월에서 멈추고 1월은 시트에서도 묻지 않습니다(A44)', async () => {
    const app = await openCalendar({ clock: clockFrom('1900-02-15T12:00') });
    await fireEvent.press(calendar().getByLabelText(ko.calendarPrevMonth));
    await act(() => {
      fireGestureHandler(getByGestureTestId('month-swipe'), [
        { state: State.BEGAN, translationX: 0 },
        { state: State.ACTIVE, translationX: 0 },
        { state: State.ACTIVE, translationX: 200, velocityX: 800 },
        { state: State.END, translationX: 200, velocityX: 800 },
      ]);
    });
    await settleApp();
    expect(calendar().getByText('1900년 2월')).toBeTruthy();
    expect(rangesOf(app)).toEqual([
      ['1900-01-31', '1900-03-10'],
      ['1900-01-31', '1900-03-10'],
    ]);

    await pick('1900-01-31');
    const sheet = within(screen.getByTestId('day-sheet'));
    expect(sheet.getByText(ko.errorDateOutOfRange)).toBeTruthy();
    expect(sheet.queryByText(ko.actionRetry)).toBeNull();
    expect(app.network.pathsOf('/v1/calendar/1900/3')).toHaveLength(1);
    expect(app.network.pathsOf('/v1/calendar/1900/1')).toHaveLength(0);
  });
});

describe('화면을 연 채 자정을 넘기면', () => {
  test('오늘과 보이는 달이 함께 옮겨 갑니다', async () => {
    await openCalendar({ clock: clockFrom('2026-10-31T23:58') });
    expect(calendar().getByText('2026년 10월')).toBeTruthy();
    await advanceTime(3 * MINUTE);
    expect(calendar().getByText('2026년 11월')).toBeTruthy();
    expect(labelOf('2026-11-01')).toContain(ko.dayCellToday);
    expect(isSelected('2026-11-01')).toBe(true);
  });

  test('고른 날이 있으면 그 달에 머뭅니다', async () => {
    await openCalendar({ clock: clockFrom('2026-10-31T23:58') });
    await pick('2026-10-20');
    await goBack();
    await advanceTime(3 * MINUTE);
    expect(calendar().getByText('2026년 10월')).toBeTruthy();
    expect(isSelected('2026-10-20')).toBe(true);
    expect(labelOf('2026-10-31')).not.toContain(ko.dayCellToday);
  });
});
