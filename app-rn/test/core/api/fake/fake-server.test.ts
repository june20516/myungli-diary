import { createFakeApi, scenarioOf } from '../../../support/fixture-files';

import { OfflineError } from '@/core/api/app-error';
import { createFakeServer } from '@/core/api/fake/fake-server';
import type { Scenario } from '@/core/api/fake/scenario';
import { TokenStore } from '@/core/api/token-store';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';

const MEMBER = scenarioOf('member');
const SCENARIO: Scenario = { ...MEMBER, id: 's', lineage: ['s'] };

const ok = (body: unknown) => ({ status: 200, body });
const problem = (status: number, code: string) => ({
  status,
  body: { type: 'about:blank', title: code, status, code, traceId: 't' },
});
const getMe = (files: Record<string, unknown>) => createFakeApi(SCENARIO, files).api.GET('/v1/me');

describe('fixture 찾기', () => {
  test('member의 getMe는 프로필 있는 계정입니다', async () => {
    const { data } = await createFakeApi(MEMBER).api.GET('/v1/me');
    expect(data).toMatchObject({ hasProfile: true, consentRequired: false });
  });

  test('이어받은 시나리오의 파일을 쓰고, 자기 파일이 먼저입니다', async () => {
    const minimumIos = async (id: string) =>
      (await createFakeApi(scenarioOf(id)).api.GET('/v1/app-config')).data?.minimumVersion.ios;
    expect(MEMBER.lineage).toEqual(['member', 'new-user']);
    expect(await minimumIos('member')).toBe('1.0.0');
    expect(await minimumIos('force-update')).toBe('99.0.0');
  });

  test('경로 값의 파일이 기본 파일보다 먼저입니다', async () => {
    const { api } = createFakeApi(SCENARIO, {
      's/getCalendar.json': ok({ marker: 'default' }),
      's/getCalendar__2026-10.json': ok({ marker: 'parameter' }),
    });
    const calendar = async (month: number) =>
      (await api.GET('/v1/calendar/{year}/{month}', { params: { path: { year: 2026, month } } }))
        .data;
    expect(await calendar(10)).toEqual({ marker: 'parameter' });
    expect(await calendar(11)).toEqual({ marker: 'default' });
  });

  test('파일이 없으면 501, 계약에 없는 경로는 404입니다', async () => {
    await expect(getMe({})).rejects.toMatchObject({ status: 501, code: 'not_implemented' });
    const server = createFakeServer(SCENARIO, () => undefined);
    const response = await server.send(new Request('http://localhost:8080/v1/nowhere'));
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: 'route.not_found' });
  });

  test('오류 파일은 problem으로 답합니다', async () => {
    await expect(getMe({ 's/getMe.json': problem(403, 'some.code') })).rejects.toMatchObject({
      status: 403,
      code: 'some.code',
    });
  });

  test.each([
    { sequence: [], status: 200 },
    { sequence: [] },
    { sequence: [{ status: 200 }], body: 1 },
    { body: {} },
  ])('모양이 틀린 파일은 오류입니다: %j', async (content) => {
    await expect(getMe({ 's/getMe.json': content })).rejects.toThrow('s/getMe.json');
  });
});

describe('네트워크 상태', () => {
  test('offline 시나리오는 연결 오류입니다', async () => {
    const { api } = createFakeApi(scenarioOf('offline'));
    await expect(api.GET('/v1/me')).rejects.toBeInstanceOf(OfflineError);
  });

  test('delayMs만큼 기다린 뒤 답합니다', async () => {
    const { api } = createFakeApi({ ...SCENARIO, delayMs: 80 }, { 's/getMe.json': ok({}) });
    const startedAt = performance.now();
    await api.GET('/v1/me');
    expect(performance.now() - startedAt).toBeGreaterThanOrEqual(75);
  });
});

describe('sequence', () => {
  const files = { 's/getMe.json': { sequence: [ok({ marker: 1 }), ok({ marker: 2 })] } };

  test('부를 때마다 다음 응답이고, 끝나면 마지막을 되풀이합니다', async () => {
    const { api } = createFakeApi(SCENARIO, files);
    const read = async () => (await api.GET('/v1/me')).data;
    expect([await read(), await read(), await read()]).toEqual([
      { marker: 1 },
      { marker: 2 },
      { marker: 2 },
    ]);
  });

  test('대역 서버마다 처음부터 셉니다', async () => {
    expect((await getMe(files)).data).toEqual({ marker: 1 });
    expect((await getMe(files)).data).toEqual({ marker: 1 });
  });
});

describe('실제 인증 층과 함께', () => {
  const EXPIRED = problem(401, 'auth.token_expired');
  const REFRESHED = ok({ accessToken: 'new-access', refreshToken: 'new-refresh' });

  async function signedInApi(getMeResponses: unknown[]) {
    const tokens = new TokenStore(createMemorySecureStore());
    await tokens.save({ accessToken: 'old-access', refreshToken: 'old-refresh' });
    return createFakeApi(
      SCENARIO,
      { 's/getMe.json': { sequence: getMeResponses }, 's/refreshToken.json': REFRESHED },
      tokens,
    );
  }

  test('만료된 토큰은 한 번 갱신하고 다시 보냅니다', async () => {
    const { api, server, tokens } = await signedInApi([EXPIRED, ok({ hasProfile: true })]);
    expect((await api.GET('/v1/me')).data).toEqual({ hasProfile: true });
    expect(server.requestsOf('refreshToken').map(({ body }) => body)).toEqual([
      { refreshToken: 'old-refresh' },
    ]);
    expect(server.requestsOf('getMe').map(({ headers }) => headers.get('Authorization'))).toEqual([
      'Bearer old-access',
      'Bearer new-access',
    ]);
    expect(await tokens.refreshToken()).toBe('new-refresh');
  });

  test('다시 보내도 만료면 거기서 끝냅니다', async () => {
    const { api, server } = await signedInApi([EXPIRED, EXPIRED, ok({})]);
    await expect(api.GET('/v1/me')).rejects.toMatchObject({ code: 'auth.token_expired' });
    expect(server.requestsOf('getMe')).toHaveLength(2);
  });
});

describe('프로필', () => {
  const PROFILE = { honorific: '하늘', language: 'ko', notification: { status: 'not_asked' } };
  const saved = (profile: object) => ok({ profile, warnings: [] });
  const patch = async (api: ReturnType<typeof createFakeApi>['api'], body: object) =>
    (await api.PATCH('/v1/me/profile', { body })).data?.profile;

  test('보낸 필드만 덮고 다음 저장이 이어 갑니다', async () => {
    const { api } = createFakeApi(SCENARIO, { 's/updateProfile.json': saved(PROFILE) });
    expect(await patch(api, { language: 'en' })).toMatchObject({
      language: 'en',
      honorific: '하늘',
    });
    const notification = { status: 'enabled', time: '07:30' };
    expect(await patch(api, { notification })).toMatchObject({ language: 'en', notification });
  });

  test('만든 프로필 위에 저장합니다', async () => {
    const { api } = createFakeApi(SCENARIO, {
      's/createProfile.json': saved({ ...PROFILE, honorific: '별님' }),
      's/updateProfile.json': saved(PROFILE),
    });
    await api.PUT('/v1/me/profile', { body: PROFILE as never });
    expect(await patch(api, { language: 'en' })).toMatchObject({
      honorific: '별님',
      language: 'en',
    });
  });

  test('오류 파일은 그대로 답합니다', async () => {
    const { api } = createFakeApi(SCENARIO, {
      's/updateProfile.json': problem(503, 'service.unavailable'),
    });
    await expect(patch(api, { language: 'en' })).rejects.toMatchObject({ status: 503 });
  });

  test('읽기 파일이 없으면 저장한 프로필로 답합니다', async () => {
    const { api } = createFakeApi(SCENARIO, { 's/updateProfile.json': saved(PROFILE) });
    const language = async () => (await api.GET('/v1/me/profile')).data?.language;
    expect(await language()).toBe('ko');
    await patch(api, { language: 'ja' });
    expect(await language()).toBe('ja');
  });
});

describe('기기 알림(D157 ③)', () => {
  const register = async (api: ReturnType<typeof createFakeApi>['api']) =>
    (await api.POST('/v1/devices', { body: { platform: 'ios', installationId: 'i' } })).data;

  test('처음에는 시나리오의 값이고, 바꾸면 다시 등록해도 그 값입니다', async () => {
    const { api } = createFakeApi(scenarioOf('member-notify-on'));
    const device = await register(api);
    expect(device).toMatchObject({
      platform: 'ios',
      installationId: 'i',
      notification: { status: 'enabled', time: '08:00' },
    });
    await api.PUT('/v1/devices/{id}/notification', {
      params: { path: { id: device?.id ?? '' } },
      body: { status: 'disabled' },
    });
    expect((await register(api))?.notification).toEqual({ status: 'disabled' });
  });

  test('이번에 프로필을 만든 계정은 아직 정하지 않은 상태입니다', async () => {
    const { api } = createFakeApi(MEMBER, {
      'member/createProfile.json': ok({ profile: {} }),
      'member/registerDevice.json': {
        status: 201,
        body: { id: 'd', notification: { status: 'disabled' } },
      },
    });
    await api.PUT('/v1/me/profile', { body: {} as never });
    expect(await register(api)).toMatchObject({ id: 'd', notification: { status: 'not_asked' } });
  });

  test('다른 기기의 알림은 404입니다', async () => {
    const { api } = createFakeApi(MEMBER);
    await register(api);
    await expect(
      api.PUT('/v1/devices/{id}/notification', {
        params: { path: { id: 'other' } },
        body: { status: 'disabled' },
      }),
    ).rejects.toMatchObject({ status: 404, code: 'device.not_found' });
  });
});

describe('달력 fixture', () => {
  const calendar = async (month: number) =>
    (
      await createFakeApi(MEMBER).api.GET('/v1/calendar/{year}/{month}', {
        params: { path: { year: 2026, month } },
      })
    ).data?.days ?? [];

  test('9월부터 11월까지 날짜 수와 절기, 한국 음력이 맞습니다', async () => {
    const [september, october, november] = [
      await calendar(9),
      await calendar(10),
      await calendar(11),
    ];
    expect([september.length, october.length, november.length]).toEqual([30, 31, 30]);
    const dayOf = (days: typeof october, date: string) => days.find((day) => day.date === date);
    expect(dayOf(october, '2026-10-08')?.solarTerm?.kind).toBe('hallo');
    expect(dayOf(october, '2026-10-23')?.solarTerm?.kind).toBe('sanggang');
    expect(dayOf(november, '2026-11-07')?.solarTerm?.kind).toBe('ipdong');
    expect(dayOf(october, '2026-10-11')?.lunar).toMatchObject({ month: 9, day: 1 });
    expect(new Set(october.map(({ luckLevel }) => luckLevel)).size).toBe(4);
  });

  test('오늘 칸은 오늘 화면과 일진, 날의 성격이 같습니다', async () => {
    const { data: daily } = await createFakeApi(MEMBER).api.GET('/v1/daily/{date}', {
      params: { path: { date: '2026-10-13' } },
    });
    const today = (await calendar(10)).find(({ date }) => date === '2026-10-13');
    expect(today).toMatchObject({
      pillar: daily?.dayPillar,
      dayKind: daily?.dayKind,
      characterReason: daily?.characterReason,
      luckLevel: 'good',
    });
    expect(today?.score).toBeGreaterThanOrEqual(2);
  });

  test('calendar-error는 503입니다', async () => {
    await expect(
      createFakeApi(scenarioOf('calendar-error')).api.GET('/v1/calendar/{year}/{month}', {
        params: { path: { year: 2026, month: 10 } },
      }),
    ).rejects.toMatchObject({ status: 503 });
  });
});
