import { router } from 'expo-router';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, openPath, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';
import { scrollWheel, wheelValue } from '../support/wheel';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { datedPathOf, schedulePathOf } from '@/core/ia/dated-path';
import { messagesByLanguage } from '@/core/l10n/messages';
import type * as accountServices from '@/shell/account-services';

type Schedule = components['schemas']['Schedule'];

const mockAccounts: accountServices.AccountServices[] = [];
jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('@/shell/account-services', () => {
  const actual = jest.requireActual<typeof accountServices>('@/shell/account-services');
  return {
    ...actual,
    createAccountServices: (options: Parameters<typeof actual.createAccountServices>[0]) => {
      const account = actual.createAccountServices(options);
      mockAccounts.push(account);
      return account;
    },
  };
});

const { ko } = messagesByLanguage;
const NEW = datedPathOf('event-edit', '2026-10-20' as CalendarDate);
const ORDINARY_DAY = '특별히 돕거나 막는 기운이 없는 보통의 날이에요.';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  mockAccounts.length = 0;
});
afterEach(endFlowTest);

/** 오늘 화면 위에 새 일정을 쌓아 엽니다. */
async function openNew(path: string = NEW, answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  await openPath(path);
  return app;
}

/** 오늘의 시각 일정(09:07, 메모 있음)을 고치는 화면을 엽니다. */
async function openMorning(answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  const account = mockAccounts.at(-1);
  const today = '2026-10-13' as CalendarDate;
  const found = (await account?.schedules.list(today, today))?.find(({ time }) => time);
  if (!account || !found) throw new Error('오늘의 시각 일정이 없습니다');
  const morning = { ...found, memo: '안건 정리' };
  account.scheduleEditor.handOver(morning);
  await openPath(schedulePathOf(morning.id));
  return { ...app, morning };
}

const edit = () => within(screen.getByTestId('event-edit'));
const isOpen = () => screen.queryByTestId('event-edit') !== null;
const title = () => screen.getByTestId('event-edit.title.hint');
const memo = () => screen.getByTestId('event-edit.memo.hint');
const typeTitle = (text: string) => fireEvent.changeText(title(), text);
const saveButton = () => screen.getByTestId('event-edit.save.cta');
const save = () => press('event-edit.save.cta');
const choose = (label: string) => fireEvent.press(edit().getByText(label));
const turn = async (wheel: string, index: number) => {
  await scrollWheel(wheel, index);
  await advanceTime(1000);
};
const confirmDelete = async () => {
  await press('event-edit.delete.cta');
  await fireEvent.press(screen.getByText(ko.eventEditDeleteConfirmDelete));
  await settleApp();
};
const isWrite = (request: Request) =>
  request.method !== 'GET' && pathOfRequest(request).startsWith('/v1/schedules');
const isBannerShown = () => screen.queryByText(ko.eventEditOfflineNotice) !== null;

describe('새 일정', () => {
  test('그날의 성격 한 줄이 있고, 하루 종일로 시작하며, 제목이 없으면 저장할 수 없습니다', async () => {
    await openNew();
    expectAppBarTitle('event-edit', ko.eventEditBarTitle);
    expect(edit().getByLabelText(ORDINARY_DAY)).toBeTruthy();
    expect(wheelValue('date-picker-day')).toBe(ko.datePickerDayItem({ day: 20 }));
    expect(screen.queryByTestId('event-edit-time')).toBeNull();
    expect(screen.queryByTestId('event-edit.delete.cta')).toBeNull();
    expect(saveButton()).toBeDisabled();
    await typeTitle('   ');
    expect(saveButton()).toBeDisabled();
    await typeTitle('산책');
    expect(saveButton()).toBeEnabled();
  });

  test('날짜가 없으면 오늘이고, 날짜를 바꾸면 성격도 그날의 것입니다', async () => {
    await openNew('/event-edit');
    expect(wheelValue('date-picker-day')).toBe(ko.datePickerDayItem({ day: 13 }));
    expect(edit().queryByLabelText(ORDINARY_DAY)).toBeNull();
    await turn('date-picker-day', 19);
    expect(edit().getByLabelText(ORDINARY_DAY)).toBeTruthy();
  });

  test('지원하지 않는 날짜에 멈추면 저장할 수 없습니다', async () => {
    await openNew();
    await typeTitle('산책');
    await turn('date-picker-year', 0);
    await turn('date-picker-month', 0);
    expect(wheelValue('date-picker-day')).toBe(ko.datePickerDayItem({ day: 20 }));
    expect(saveButton()).toBeDisabled();
    await turn('date-picker-day', 30);
    expect(saveButton()).toBeEnabled();
  });

  test('성격을 기다리는 동안 그 줄만 뼈대이고, 입력은 막지 않습니다', async () => {
    covers({ states: ['event-edit:loading'] });
    await openNew(NEW, (request) =>
      isGet(request, '/v1/calendar/2026/10') ? new Promise(() => undefined) : null,
    );
    const hint = within(screen.getByTestId('event-edit.character.hint'));
    expect(hint.queryByLabelText(ORDINARY_DAY)).toBeNull();
    expect(screen.getByTestId('event-edit.character.hint').children).toHaveLength(1);
    await typeTitle('산책');
    expect(saveButton()).toBeEnabled();
  });

  test('성격을 받지 못하면 줄이 없고 저장은 됩니다', async () => {
    const app = await openNew(NEW, (request) =>
      isGet(request, '/v1/calendar/2026/10') ? Promise.reject(new OfflineError()) : null,
    );
    expect(screen.getByTestId('event-edit.character.hint').children).toHaveLength(0);
    await typeTitle('산책');
    await save();
    expect(app.server.requestsOf('createSchedule')).toHaveLength(1);
    expect(isOpen()).toBe(false);
  });

  test('시간 지정이면 9시에서 시작하는 5분 휠이 나오고, 고른 시각과 메모로 만든 뒤 닫힙니다', async () => {
    covers({ decisions: ['D47', 'D39'] });
    const app = await openNew();
    await typeTitle(' 산책 ');
    await choose(ko.eventEditTimed);
    await settleApp();
    await fireEvent.changeText(memo(), '공원');
    await save();
    expect(app.server.requestsOf('createSchedule').map(({ body }) => body)).toEqual([
      { date: '2026-10-20', allDay: false, time: '09:00', title: '산책', memo: '공원' },
    ]);
    expect(isOpen()).toBe(false);
    expect(screen).toHavePathname('/today');
  });

  test('공백뿐인 메모는 메모 없이 만듭니다', async () => {
    const app = await openNew();
    await typeTitle('산책');
    await fireEvent.changeText(memo(), '  \n ');
    await save();
    expect(app.server.requestsOf('createSchedule')[0]?.body).toEqual({
      date: '2026-10-20',
      allDay: true,
      title: '산책',
    });
  });

  test('오늘의 일정을 만들면 오늘 화면이 바뀝니다', async () => {
    const app = await openNew('/event-edit');
    const before = app.server.requestsOf('listSchedules').length;
    await typeTitle('산책');
    await save();
    expect(app.server.requestsOf('listSchedules').length).toBeGreaterThan(before);
  });

  test('연결하지 못하면 배너를 보이고 입력을 지키며, 다시 저장할 수 있습니다', async () => {
    covers({ states: ['event-edit:offline'], decisions: ['D47'] });
    const app = await openNew(NEW, (request) =>
      isWrite(request) ? Promise.reject(new OfflineError()) : null,
    );
    await typeTitle('산책');
    expect(isBannerShown()).toBe(false);
    await save();
    expect(isBannerShown()).toBe(true);
    expect(title().props.value).toBe('산책');
    app.network.answer = () => null;
    await save();
    expect(app.server.requestsOf('createSchedule')).toHaveLength(1);
    expect(isOpen()).toBe(false);
  });

  test('그 밖의 실패는 토스트로 알리고 화면과 입력이 남습니다', async () => {
    covers({ states: ['event-edit:error'] });
    await openNew(NEW, (request) => (isWrite(request) ? problemResponse(503, 'internal') : null));
    await typeTitle('산책');
    await save();
    expect(screen.getByTestId('event-edit.save.failed')).toBeTruthy();
    expect(screen.getByText(ko.eventEditSaveFailed)).toBeTruthy();
    expect(isBannerShown()).toBe(false);
    expect(title().props.value).toBe('산책');
    expect(saveButton()).toBeEnabled();
  });

  test('저장하는 동안 두 번 눌러도 한 번만 만들고, 입력과 뒤로 가기를 막습니다', async () => {
    let answer: () => void = () => undefined;
    const app = await openNew(NEW, (request, server) =>
      isWrite(request)
        ? new Promise((resolve) => {
            answer = () => {
              resolve(server.send(request));
            };
          })
        : null,
    );
    await typeTitle('산책');
    await choose(ko.eventEditTimed);
    await save();
    await save();
    expect(screen.getByTestId('event-edit-date')).toHaveProp('pointerEvents', 'none');
    expect(screen.getByTestId('event-edit-time')).toHaveProp('pointerEvents', 'none');
    expect(title()).toHaveProp('editable', false);
    await back.press();
    await settleApp();
    expect(isOpen()).toBe(true);

    await act(() => {
      answer();
    });
    await settleApp();
    expect(app.server.requestsOf('createSchedule')).toHaveLength(1);
    expect(isOpen()).toBe(false);
  });

  test('바닥에서 열었으면 뒤로 버튼이 없고, 저장하면 달력으로 갑니다', async () => {
    await openWithNetwork();
    await act(() => {
      router.dismissAll();
      router.replace(NEW);
    });
    await settleApp();
    expect(edit().queryByRole('button', { name: ko.appBarBack })).toBeNull();
    await typeTitle('산책');
    await save();
    expect(screen).toHavePathname('/calendar');
  });

  test('열어 둔 채 로그아웃하면 처음 화면으로 갑니다', async () => {
    const app = await openNew();
    await act(() => app.tokens.signOut());
    await settleApp();
    expect(isOpen()).toBe(false);
    expect(screen).toHavePathname('/welcome');
  });
});

describe('고치기', () => {
  const pathOfSchedule = ({ id }: Schedule) => `/v1/schedules/${id}`;

  test('시각은 5분 아래로 맞춰 보이고, 바꾼 것만 보냅니다(A36)', async () => {
    const { server, morning } = await openMorning();
    expect(title().props.value).toBe(morning.title);
    expect(memo().props.value).toBe(morning.memo);
    expect(morning.time).toBe('09:07');
    expect(wheelValue('time-picker-minute')).toMatch(/5/);
    // 하루 종일로 바꿨다가 되돌려도 원래 시각이 남습니다.
    await choose(ko.eventEditAllDay);
    expect(screen.queryByTestId('event-edit-time')).toBeNull();
    await choose(ko.eventEditTimed);
    expect(wheelValue('time-picker-minute')).toMatch(/5/);
    await typeTitle('팀 회의');
    await save();
    expect(server.requestsOf('updateSchedule').map(({ body }) => body)).toEqual([
      { title: '팀 회의' },
    ]);
    expect(isOpen()).toBe(false);
  });

  test('바꾼 것이 없으면 묻지 않고 닫습니다', async () => {
    const { server } = await openMorning();
    await save();
    expect(server.requestsOf('updateSchedule')).toHaveLength(0);
    expect(isOpen()).toBe(false);
  });

  test('확인을 받고 지웁니다. 취소하면 그대로입니다', async () => {
    const { server } = await openMorning();
    await press('event-edit.delete.cta');
    expect(screen.getByTestId('event-edit.delete.confirm')).toBeTruthy();
    await fireEvent.press(screen.getByText(ko.eventEditDeleteConfirmCancel));
    await settleApp();
    expect(server.requestsOf('deleteSchedule')).toHaveLength(0);
    expect(isOpen()).toBe(true);
    await confirmDelete();
    expect(server.requestsOf('deleteSchedule')).toHaveLength(1);
    expect(isOpen()).toBe(false);
  });

  test.each(['고치기', '지우기'])('%s: 이미 없는 일정이면 알리고 닫습니다(A41)', async (action) => {
    const { server, morning } = await openMorning();
    await server.send(
      new Request(`http://localhost${pathOfSchedule(morning)}`, { method: 'DELETE' }),
    );
    if (action === '고치기') {
      await typeTitle('팀 회의');
      await save();
    } else {
      await confirmDelete();
    }
    expect(screen.getByText(ko.errorUnexpected)).toBeTruthy();
    expect(isOpen()).toBe(false);
  });

  test('연결하지 못해 지우지 못하면 배너를 보이고 남습니다', async () => {
    const { morning } = await openMorning((request) =>
      request.method === 'DELETE' ? Promise.reject(new OfflineError()) : null,
    );
    await confirmDelete();
    expect(isBannerShown()).toBe(true);
    expect(title().props.value).toBe(morning.title);
  });

  test('넘겨받은 일정이 없으면 오늘의 새 일정입니다', async () => {
    await openNew(schedulePathOf('gone'));
    expect(title().props.value).toBe('');
    expect(screen.queryByTestId('event-edit.delete.cta')).toBeNull();
  });
});
