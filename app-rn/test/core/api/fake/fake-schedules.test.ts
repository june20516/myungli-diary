import { createFakeApi, scenarioOf } from '../../../support/fixture-files';

import type { components } from '@/core/api/gen/schema';

type ScheduleInput = components['schemas']['ScheduleInput'];

const MEMBER = scenarioOf('member');
const HIKE: ScheduleInput = { date: '2026-10-25', allDay: true, title: '등산' };
const SCENARIO_NOW = '2026-10-13T03:00:00Z';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function openSchedules(...options: Parameters<typeof createFakeApi>) {
  const { api } = createFakeApi(...options);
  return {
    list: async (from: string, to = from) =>
      (await api.GET('/v1/schedules', { params: { query: { from, to } } })).data?.items ?? [],
    create: (body: ScheduleInput, key = 'default-key') =>
      api.POST('/v1/schedules', { body, params: { header: { 'Idempotency-Key': key } } }),
    update: async (id: string, body: object) =>
      (await api.PATCH('/v1/schedules/{id}', { params: { path: { id } }, body })).data,
    remove: (id: string) => api.DELETE('/v1/schedules/{id}', { params: { path: { id } } }),
  };
}

let schedules: ReturnType<typeof openSchedules>;
beforeEach(() => {
  schedules = openSchedules(MEMBER);
});

/** member의 10월 20일 일정 하나. */
async function dentist() {
  const [schedule] = await schedules.list('2026-10-20');
  if (!schedule) throw new Error('fixture에 10월 20일 일정이 없습니다');
  return schedule;
}

test('처음 목록은 fixture이고 양 끝 날짜를 포함해 거릅니다', async () => {
  expect(await schedules.list('2026-10-01', '2026-10-31')).toHaveLength(4);
  expect((await schedules.list('2026-10-13')).map(({ time }) => time)).toEqual([
    undefined,
    '09:07',
    '19:00',
  ]);
  expect(await schedules.list('2026-10-14', '2026-10-19')).toEqual([]);
  expect(await schedules.list('2026-10-20')).toHaveLength(1);
});

test('만들면 201이고 그 날짜 목록에만 보입니다', async () => {
  const { data, response } = await schedules.create({
    date: '2026-10-15',
    allDay: false,
    time: '08:30',
    title: '아침 산책',
    memo: '공원 한 바퀴',
  });
  expect(response.status).toBe(201);
  expect(response.headers.get('Location')).toBe(`/v1/schedules/${data?.id ?? ''}`);
  expect(data).toMatchObject({ createdAt: SCENARIO_NOW, updatedAt: SCENARIO_NOW });
  expect(data?.id).toMatch(UUID_V4);
  expect(await schedules.list('2026-10-15')).toEqual([data]);
  expect(await schedules.list('2026-10-16', '2026-10-19')).toEqual([]);
});

test('시각까지 같은 일정은 만든 순서입니다', async () => {
  await schedules.create({ ...HIKE, title: '첫째' }, 'k1');
  await schedules.create({ ...HIKE, title: '둘째' }, 'k2');
  await schedules.create({ ...HIKE, title: '셋째' }, 'k3');
  expect((await schedules.list(HIKE.date)).map(({ title }) => title)).toEqual([
    '첫째',
    '둘째',
    '셋째',
  ]);
});

test('고치면 보낸 필드만 바뀌고, 하루 종일이면 time이, 빈 memo면 memo가 지워집니다', async () => {
  const original = await dentist();
  expect(original).toMatchObject({ time: '14:00', memo: expect.any(String) as string });

  expect(await schedules.update(original.id, { title: '치과' })).toEqual({
    ...original,
    title: '치과',
    updatedAt: SCENARIO_NOW,
  });
  const allDay = await schedules.update(original.id, { allDay: true, memo: '' });
  expect(allDay).toMatchObject({ allDay: true });
  expect(allDay).not.toHaveProperty('time');
  expect(allDay).not.toHaveProperty('memo');
  expect(await dentist()).toEqual(allDay);
});

test('날짜를 옮기면 새 날짜 목록에 보입니다', async () => {
  const { id } = await dentist();
  await schedules.update(id, { date: '2026-10-22' });
  expect(await schedules.list('2026-10-20')).toEqual([]);
  expect((await schedules.list('2026-10-22')).map((schedule) => schedule.id)).toEqual([id]);
});

test('요청에 든 server 필드는 무시합니다', async () => {
  const { id, createdAt } = await dentist();
  expect(
    await schedules.update(id, { id: 'other', createdAt: '2000-01-01T00:00:00Z', title: '치과' }),
  ).toMatchObject({ id, createdAt, title: '치과' });
});

test('지우면 204이고, 없는 일정은 404입니다', async () => {
  const { id } = await dentist();
  expect((await schedules.remove(id)).response.status).toBe(204);
  expect(await schedules.list('2026-10-20')).toEqual([]);
  const notFound = { status: 404, code: 'schedule.not_found' };
  await expect(schedules.remove(id)).rejects.toMatchObject(notFound);
  await expect(schedules.update(id, { title: '없음' })).rejects.toMatchObject(notFound);
});

test('같은 Idempotency-Key는 처음 응답이고, 본문이 다르면 422입니다', async () => {
  const first = await schedules.create(HIKE, 'key-1');
  const again = await schedules.create(HIKE, 'key-1');
  expect(again.data).toEqual(first.data);
  expect(await schedules.list(HIKE.date)).toHaveLength(1);

  await schedules.create(HIKE, 'key-2');
  expect(await schedules.list(HIKE.date)).toHaveLength(2);
  await expect(schedules.create({ ...HIKE, title: '다름' }, 'key-1')).rejects.toMatchObject({
    status: 422,
    code: 'idempotency.mismatch',
  });
});

test.each([
  [{ ...HIKE, time: '10:00' }, 422, 'request.inconsistent', '/time', 'forbidden_by_status'],
  [{ ...HIKE, allDay: false }, 422, 'request.inconsistent', '/time', 'required_by_status'],
  [{ ...HIKE, date: '2026-02-30' }, 400, 'request.invalid', '/date', 'format'],
  [{ ...HIKE, title: '' }, 400, 'request.invalid', '/title', 'minLength'],
])('%j는 거절합니다', async (input, status, code, pointer, fieldCode) => {
  await expect(schedules.create(input)).rejects.toMatchObject({
    status,
    code,
    fieldErrors: [{ pointer, code: fieldCode }],
  });
});

test('목록 범위는 62일까지이고, 거꾸로면 거절합니다', async () => {
  expect(await schedules.list('2026-10-01', '2026-12-01')).toHaveLength(4);
  await expect(schedules.list('2026-10-01', '2026-12-02')).rejects.toMatchObject({
    status: 422,
    code: 'range.too_long',
    fieldErrors: [],
  });
  await expect(schedules.list('2026-10-02', '2026-10-01')).rejects.toMatchObject({
    fieldErrors: [{ pointer: 'to', code: 'minimum' }],
  });
});

test('저장소는 대역 서버마다 새로 시작합니다', async () => {
  await schedules.create(HIKE);
  expect(await openSchedules(MEMBER).list(HIKE.date)).toEqual([]);
});

describe('시나리오의 fixture', () => {
  test('schedule-save-error는 저장만 503이고 목록은 저장소가 답합니다', async () => {
    schedules = openSchedules(scenarioOf('schedule-save-error'));
    await expect(schedules.create(HIKE)).rejects.toMatchObject({ status: 503 });
    const original = await dentist();
    await expect(schedules.update(original.id, { title: '치과' })).rejects.toMatchObject({
      status: 503,
    });
    expect(await dentist()).toEqual(original);
  });

  test('목록의 오류 파일이 저장소보다 먼저이고, 파일이 없으면 빈 목록입니다', async () => {
    const unavailable = { status: 503, body: { status: 503, code: 'service.unavailable' } };
    await expect(
      openSchedules(MEMBER, { 'member/listSchedules.json': unavailable }).list('2026-10-01'),
    ).rejects.toMatchObject({ status: 503 });
    expect(await openSchedules(MEMBER, {}).list('2026-10-01')).toEqual([]);
  });
});
