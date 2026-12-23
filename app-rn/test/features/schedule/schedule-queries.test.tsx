import { QueryClientProvider, QueryObserver } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { createAccountData } from '../../support/account-data';
import { problemResponse } from '../../support/fake-server';
import { createScheduleServer, schedules as seeded } from '../../support/schedule-server';
import { signedInTokens } from '../../support/signed-in-tokens';

import { OfflineError } from '@/core/api/app-error';
import {
  type CalendarDate,
  type CalendarMonth,
  supportedGridRange,
} from '@/core/clock/calendar-date';
import { createAppQueryClient, forgetReceived } from '@/core/query/query-client';
import { createScheduleEditor } from '@/features/schedule/application/schedule-editor';
import {
  refetchSchedulesAround,
  type ScheduleRange,
  schedulesOptions,
  useSchedulesOn,
} from '@/features/schedule/application/schedule-queries';
import { createScheduleRepository } from '@/features/schedule/data/schedule-repository';
import { summarizeToday } from '@/features/schedule/model/day-schedules';
import { draftOfSchedule, type ScheduleDraft } from '@/features/schedule/model/schedule-draft';

const TODAY = '2026-10-13' as CalendarDate;
const october = supportedGridRange('2026-10' as CalendarMonth);
// 12월 격자는 10월 격자와 겹치지 않습니다.
const december = supportedGridRange('2026-12' as CalendarMonth);

const walk: ScheduleDraft = {
  date: '2026-10-14' as CalendarDate,
  allDay: false,
  time: '08:30',
  isTimeTouched: true,
  title: '산책',
  memo: '',
};

const settleAll = () => new Promise((resolve) => setTimeout(resolve, 10));
const offline = () => {
  throw new OfflineError();
};

function createGate() {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
}

function setUp() {
  const scheduleServer = createScheduleServer();
  const { api, server, reporter } = createAccountData((request) => scheduleServer.answer(request));
  const client = createAppQueryClient(reporter);
  const repository = createScheduleRepository(api);
  const tokens = signedInTokens();
  const editor = createScheduleEditor({ schedules: repository, client, tokens });

  function watch(range: ScheduleRange) {
    const observer = new QueryObserver(client, schedulesOptions(repository, range));
    const close = observer.subscribe(() => undefined);
    return {
      close,
      state: () => observer.getCurrentResult(),
      titles: () => observer.getCurrentResult().data?.map(({ title }) => title),
    };
  }
  const requestsOf = (method: string) =>
    server.requests.filter((request) => request.method === method);
  const askedFrom = () =>
    requestsOf('GET').map((request) => new URL(request.url).searchParams.get('from'));
  const heldRanges = () => client.getQueryCache().getAll().length;
  return {
    scheduleServer,
    client,
    repository,
    tokens,
    editor,
    watch,
    requestsOf,
    askedFrom,
    heldRanges,
  };
}

describe('기간의 일정', () => {
  test('두 날짜를 포함해 묻고, 다시 받을 수 있습니다', async () => {
    const { client, watch, askedFrom, requestsOf } = setUp();
    const grid = watch(october);
    await settleAll();
    expect(grid.titles()).toEqual(['엄마 생신', '팀 주간 회의', '요가 수업', '치과']);
    expect(new URL(requestsOf('GET')[0]?.url ?? '').search).toBe('?from=2026-09-27&to=2026-11-07');

    await refetchSchedulesAround(client, [TODAY]);
    expect(askedFrom()).toEqual(['2026-09-27', '2026-09-27']);
  });

  test('오프라인에서 다시 받지 못해도 받아 둔 목록이 남습니다(A34)', async () => {
    const { client, watch, scheduleServer } = setUp();
    const grid = watch(october);
    await settleAll();
    scheduleServer.intercept = offline;
    await refetchSchedulesAround(client, [TODAY]);
    expect(grid.titles()).toHaveLength(4);
  });

  test('받은 적이 없으면 오류입니다', async () => {
    const { watch, scheduleServer } = setUp();
    scheduleServer.intercept = offline;
    const grid = watch(october);
    await settleAll();
    expect(grid.state().error).toMatchObject({ name: 'OfflineError' });
  });

  test('격자는 보는 화면이 없어도 남고, 하루는 버립니다', async () => {
    const { watch, heldRanges } = setUp();
    const grid = watch(october);
    const day = watch({ from: TODAY, to: TODAY });
    await settleAll();
    expect(heldRanges()).toBe(2);
    grid.close();
    day.close();
    await settleAll();
    expect(heldRanges()).toBe(1);
  });

  test('로그아웃하면 남은 것을 버리고, 보는 화면도 값이 없는 상태에서 다시 받습니다', async () => {
    const { client, watch, heldRanges, scheduleServer } = setUp();
    watch(december).close();
    const grid = watch(october);
    await settleAll();
    const gate = createGate();
    scheduleServer.intercept = () => gate.opened.then(() => null);
    const forgetting = forgetReceived(client);
    expect(heldRanges()).toBe(1);
    expect(grid.state()).toMatchObject({ data: undefined, isPending: true });
    gate.open();
    await forgetting;
    expect(grid.titles()).toHaveLength(4);
  });

  test('저장하기 전에 떠난 응답이 늦게 와도 저장한 뒤의 값을 덮지 않습니다', async () => {
    const { watch, editor, scheduleServer, requestsOf } = setUp();
    const gate = createGate();
    scheduleServer.intercept = () => {
      scheduleServer.intercept = () => null;
      return gate.opened.then(() => null);
    };
    const grid = watch(october);
    await settleAll();
    await editor.save(walk);
    expect(grid.titles()).toContain('산책');
    gate.open();
    await settleAll();
    expect(requestsOf('GET')).toHaveLength(2);
    expect(grid.titles()).toContain('산책');
  });
});

describe('저장', () => {
  test('처리 중에 다시 누르면 무시합니다', async () => {
    const { editor, scheduleServer, requestsOf } = setUp();
    const gate = createGate();
    scheduleServer.intercept = () => gate.opened.then(() => null);
    const first = editor.save(walk);
    expect(editor.store.getState().isBusy).toBe(true);
    expect(await editor.save(walk)).toBeNull();
    expect(await editor.delete(seeded.morning)).toBe(false);
    gate.open();
    expect(await first).toMatchObject({ title: '산책' });
    expect(requestsOf('POST')).toHaveLength(1);
    expect(editor.store.getState().isBusy).toBe(false);
  });

  const keysOf = (requests: Request[]) =>
    requests.map((request) => request.headers.get('Idempotency-Key'));
  const unavailable = () => problemResponse(503, 'service.unavailable');

  test('실패한 만들기를 같은 내용으로 다시 보내면 같은 키, 내용이 다르면 새 키입니다', async () => {
    const { editor, scheduleServer, requestsOf } = setUp();
    scheduleServer.intercept = unavailable;
    await expect(editor.save(walk)).rejects.toMatchObject({ status: 503 });
    scheduleServer.intercept = () => null;
    await editor.save({ ...walk });
    await editor.save({ ...walk, title: '달리기' });
    const [failed, retried, other] = keysOf(requestsOf('POST'));
    expect(retried).toBe(failed);
    expect(other).not.toBe(retried);
  });

  test('로그아웃하면 실패한 만들기의 키를 버립니다', async () => {
    const { editor, tokens, scheduleServer, requestsOf } = setUp();
    scheduleServer.intercept = unavailable;
    await expect(editor.save(walk)).rejects.toMatchObject({ status: 503 });
    await tokens.signOut();
    scheduleServer.intercept = () => null;
    await editor.save(walk);
    expect(new Set(keysOf(requestsOf('POST'))).size).toBe(2);
  });

  test('저장할 수 없는 입력은 묻지 않고 던집니다', async () => {
    const { editor, requestsOf } = setUp();
    await expect(editor.save({ ...walk, time: null })).rejects.toThrow();
    expect(requestsOf('POST')).toEqual([]);
    expect(editor.store.getState().isBusy).toBe(false);
  });

  test('바뀐 날짜를 품은 기간만 다시 받습니다', async () => {
    const { editor, watch, askedFrom } = setUp();
    const grid = watch(october);
    watch(december);
    await settleAll();
    await editor.save(walk);
    expect(askedFrom()).toEqual([october.from, december.from, october.from]);
    expect(grid.titles()).toContain('산책');
  });

  test('날짜를 옮기면 두 날짜의 기간을 모두 다시 받습니다', async () => {
    const { editor, watch } = setUp();
    const from = watch(october);
    const to = watch(december);
    await settleAll();
    const moved = { ...draftOfSchedule(seeded.dentist), date: '2026-12-03' as CalendarDate };
    await editor.save(moved, seeded.dentist);
    expect(from.titles()).not.toContain('치과');
    expect(to.titles()).toEqual(['치과']);
  });

  test('고치기는 바뀐 필드만 보내고, 바뀐 것이 없으면 묻지 않습니다', async () => {
    const { editor, requestsOf } = setUp();
    const { morning } = seeded;
    expect(await editor.save(draftOfSchedule(morning), morning)).toBe(morning);
    expect(requestsOf('PATCH')).toEqual([]);
    await editor.save({ ...draftOfSchedule(morning), title: '회고' }, morning);
    expect(await requestsOf('PATCH')[0]?.json()).toEqual({ title: '회고' });
  });

  test('지우면 그날의 기간을 다시 받습니다', async () => {
    const { editor, watch } = setUp();
    const grid = watch(october);
    await settleAll();
    expect(await editor.delete(seeded.evening)).toBe(true);
    expect(grid.titles()).toEqual(['엄마 생신', '팀 주간 회의', '치과']);
  });

  test.each([
    [
      '고치기',
      (editor: ReturnType<typeof createScheduleEditor>) =>
        editor.save({ ...draftOfSchedule(seeded.morning), title: '회고' }, seeded.morning),
    ],
    ['지우기', (editor: ReturnType<typeof createScheduleEditor>) => editor.delete(seeded.morning)],
  ])('이미 없는 일정이면 다시 받은 뒤 ScheduleGone입니다(A41): %s', async (_, change) => {
    const { editor, watch, scheduleServer } = setUp();
    const grid = watch(october);
    await settleAll();
    scheduleServer.store.remove('morning');
    await expect(change(editor)).rejects.toMatchObject({ name: 'ScheduleGone' });
    expect(grid.titles()).toEqual(['엄마 생신', '요가 수업', '치과']);
    expect(editor.store.getState().isBusy).toBe(false);
  });

  test('code가 다른 404는 ScheduleGone이 아닙니다', async () => {
    const { repository, scheduleServer } = setUp();
    scheduleServer.intercept = () => problemResponse(404, 'route.not_found');
    await expect(repository.delete('morning')).rejects.toMatchObject({ code: 'route.not_found' });
  });

  test('오프라인이면 OfflineError입니다(D47 ②)', async () => {
    const { editor, scheduleServer } = setUp();
    scheduleServer.intercept = offline;
    await expect(editor.save(walk)).rejects.toMatchObject({ name: 'OfflineError' });
    expect(editor.store.getState().isBusy).toBe(false);
  });
});

describe('하루의 일정', () => {
  async function openDay(data: ReturnType<typeof setUp>, date = TODAY) {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={data.client}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useSchedulesOn(data.repository, date), { wrapper });
    await act(settleAll);
    return { result, titles: () => result.current.data?.map(({ title }) => title) };
  }
  const todayTitles = ['엄마 생신', '팀 주간 회의', '요가 수업'];

  test('들고 있는 격자가 없으면 하루만 받습니다', async () => {
    const data = setUp();
    const day = await openDay(data);
    expect(day.titles()).toEqual(todayTitles);
    expect(data.askedFrom()).toEqual([TODAY]);
  });

  test('그날을 품은 격자가 있으면 거기서 고르고, 저장한 뒤의 목록을 따릅니다', async () => {
    const data = setUp();
    data.watch(october);
    await settleAll();
    const day = await openDay(data);
    expect(day.titles()).toEqual(todayTitles);
    expect(data.askedFrom()).toEqual([october.from]);
    await act(async () => {
      await data.editor.delete(seeded.evening);
      await settleAll();
    });
    expect(day.titles()).toEqual(['엄마 생신', '팀 주간 회의']);
  });

  test('오늘 일정을 만들면 오늘 화면의 요약이 바뀝니다', async () => {
    const data = setUp();
    const day = await openDay(data);
    const summary = () =>
      summarizeToday(day.result.current.data ?? [], {
        ...{ year: 2026, month: 10, day: 13 },
        ...{ hour: 12, minute: 0 },
      });
    expect(summary()).toMatchObject({ title: '요가 수업', moreCount: 2 });
    await act(async () => {
      await data.editor.save({ ...walk, date: TODAY, time: '15:00' });
      await settleAll();
    });
    expect(summary()).toMatchObject({ title: '산책', moreCount: 3 });
  });

  test('격자를 받는 중이면 따로 묻지 않고 기다립니다', async () => {
    const data = setUp();
    const gate = createGate();
    data.scheduleServer.intercept = () => gate.opened.then(() => null);
    data.watch(october);
    const day = await openDay(data);
    expect(day.result.current.isPending).toBe(true);
    expect(data.askedFrom()).toEqual([october.from]);
    gate.open();
    await act(settleAll);
    expect(day.titles()).toEqual(todayTitles);
    expect(data.askedFrom()).toEqual([october.from]);
  });

  test('기다리던 격자를 받지 못하면 하루만 받습니다', async () => {
    const data = setUp();
    const gate = createGate();
    data.scheduleServer.intercept = () =>
      gate.opened.then(() => {
        data.scheduleServer.intercept = () => null;
        return problemResponse(503, 'service.unavailable');
      });
    data.watch(october);
    const day = await openDay(data);
    gate.open();
    await act(settleAll);
    expect(day.titles()).toEqual(todayTitles);
    expect(data.askedFrom()).toEqual([october.from, TODAY]);
  });

  test('받지 못하면 오류입니다', async () => {
    const data = setUp();
    data.scheduleServer.intercept = offline;
    const day = await openDay(data);
    expect(day.result.current.error).toMatchObject({ name: 'OfflineError' });
  });
});
