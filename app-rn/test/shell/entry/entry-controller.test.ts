import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { FakePush } from '../../support/fake-push';
import {
  createRecordingServer,
  jsonResponse,
  pathOfRequest,
  problemResponse,
  tokenPair,
} from '../../support/fake-server';
import { openTestDatabase } from '../../support/node-database';
import { settleAll } from '../../support/settle-all';

import { AppError, OfflineError, UnexpectedError } from '@/core/api/app-error';
import { createAppApi } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import { type AuthEvent, TokenStore } from '@/core/api/token-store';
import type { AdConsentResult } from '@/core/platform/ad-consent';
import { createDeviceFlags, INSTALLED_KEY } from '@/core/storage/device-flags';
import { createMemorySecureStore } from '@/core/storage/memory-secure-store';
import { createThisDevice } from '@/features/device/application/this-device';
import { createDeviceRepository } from '@/features/device/data/device-repository';
import { createEntryController, REVOKE_TIME_LIMIT } from '@/shell/entry/entry-controller';

type Schemas = components['schemas'];
type Answer = () => Response | Promise<Response>;

const legal = { terms: 'https://example.com/terms', privacy: 'https://example.com/privacy' };
const member: Schemas['Me'] = {
  accountId: 'acc-1',
  consentRequired: false,
  requiredConsents: [],
  hasProfile: true,
  adFree: { active: false },
  insight: { active: false },
};
const meWith = (change: Partial<Schemas['Me']>): Answer => {
  return () => jsonResponse({ ...member, ...change });
};
const configWith = (minimum: { ios: string; android: string }): Answer => {
  return () => jsonResponse({ minimumVersion: minimum, legal });
};
const offline: Answer = () => Promise.reject(new OfflineError());

/** 답을 시험이 정한 때에 줍니다. */
function heldAnswer(answer: Answer) {
  let release = () => undefined as unknown;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { answer: () => gate.then(answer), release: () => release() };
}

async function setUp({
  isSignedIn = true,
  isInstalled = true,
  appVersion = '1.0.0',
  platform = 'ios',
}: {
  isSignedIn?: boolean;
  isInstalled?: boolean;
  appVersion?: string;
  platform?: 'ios' | 'android';
} = {}) {
  const answers: Record<string, Answer> = {
    '/v1/app-config': configWith({ ios: '1.0.0', android: '1.0.0' }),
    '/v1/me': meWith({}),
  };
  const device = { notification: { status: 'disabled' } as Schemas['NotificationSetting'] };
  const respond = async (request: Request): Promise<Response> => {
    const path = pathOfRequest(request);
    const answer = answers[path];
    if (answer) return answer();
    if (path.endsWith('/notification')) {
      device.notification = (await request.json()) as Schemas['NotificationSetting'];
    }
    return jsonResponse({ id: 'device-1', platform, ...device });
  };
  const server = createRecordingServer(respond);

  const database = openTestDatabase();
  const flags = createDeviceFlags(database);
  await flags.writeBoolean(INSTALLED_KEY, isInstalled);
  const tokens = new TokenStore(createMemorySecureStore());
  if (isSignedIn) await tokens.save(tokenPair('access', 'refresh'));
  const events: AuthEvent[] = [];
  tokens.subscribe((event) => events.push(event));

  const reporter = new FakeCrashReporter();
  const push = new FakePush();
  const { api } = createAppApi({
    baseUrl: 'http://localhost',
    tokens,
    appCheckToken: () => Promise.resolve(null),
    language: () => 'ko',
    send: server.send,
  });
  const devices = createDeviceRepository(api, flags);
  const thisDevice = createThisDevice({ devices, flags, push, platform, reporter });
  const gather = jest.fn(() => Promise.resolve<AdConsentResult>('nonPersonalized'));
  const revokePending = jest.fn(() => Promise.resolve());
  const entry = createEntryController({
    api,
    tokens,
    flags,
    thisDevice,
    adConsent: { gather },
    revokePending,
    beforeAdConsentWindow: () => Promise.resolve(),
    platform,
    appVersion,
    reporter,
  });
  return {
    ...{
      answers,
      device,
      server,
      flags,
      tokens,
      events,
      reporter,
      push,
      thisDevice,
      gather,
      revokePending,
      entry,
    },
    state: () => entry.store.getState(),
    goes: () => entry.store.getState().snapshot?.entry,
  };
}

describe('첫 계산', () => {
  test('로그아웃 상태면 내 정보를 묻지 않고, 앱 설정은 담습니다(D80)', async () => {
    const { entry, server, goes, state } = await setUp({ isSignedIn: false });
    await entry.start();
    expect(goes()).toBe('signedOut');
    expect(server.count('/v1/me')).toBe(0);
    expect(state().snapshot?.config?.legal).toEqual(legal);
  });

  test('다시 설치했으면 이전 설치의 토큰을 로그아웃 이벤트 없이 버립니다', async () => {
    const { entry, tokens, events, flags, goes } = await setUp({ isInstalled: false });
    await entry.start();
    expect(goes()).toBe('signedOut');
    expect(await tokens.refreshToken()).toBeNull();
    expect(events).toEqual([]);
    expect(await flags.readBoolean(INSTALLED_KEY)).toBe(true);
  });

  test('회원이면 이 기기를 등록하고 ready입니다', async () => {
    const { entry, server, tokens, goes } = await setUp();
    await entry.start();
    expect(goes()).toBe('ready');
    expect(server.count('/v1/devices')).toBe(1);
    expect(await tokens.refreshToken()).toBe('refresh');
  });

  test('연결이 안 되면 갈래 없이 오류이고, 다시 시도하면 이어집니다', async () => {
    const { entry, answers, state, goes, reporter } = await setUp();
    const online = answers['/v1/app-config'];
    answers['/v1/app-config'] = offline;
    await entry.start();
    expect(state()).toMatchObject({ snapshot: null, isComputing: false });
    expect(state().error).toBeInstanceOf(OfflineError);
    expect(reporter.errors).toEqual([]);

    if (online) answers['/v1/app-config'] = online;
    expect(await entry.refresh()).toBeNull();
    expect(goes()).toBe('ready');
    expect(state().error).toBeNull();
  });

  test('내 정보가 401이면 남은 토큰을 지우고 로그아웃을 한 번 알립니다', async () => {
    const { entry, answers, tokens, events, goes } = await setUp();
    answers['/v1/me'] = () => problemResponse(401, 'auth.unauthorized');
    await entry.start();
    await settleAll();
    expect(goes()).toBe('signedOut');
    expect(await tokens.hasSession()).toBe(false);
    expect(events).toEqual(['signedOut']);
  });

  test('refresh가 거부돼 이미 로그아웃했으면 다시 알리지 않습니다', async () => {
    const { entry, answers, tokens, events, goes } = await setUp({ isSignedIn: false });
    await tokens.seedRefreshToken('old');
    answers['/v1/auth/refresh'] = () => problemResponse(401, 'auth.refresh_invalid');
    await entry.start();
    await settleAll();
    expect(goes()).toBe('signedOut');
    expect(events).toEqual(['signedOut']);
  });

  test('그 밖의 실패는 오류로 남고 로그아웃하지 않습니다', async () => {
    const { entry, answers, state, events } = await setUp();
    answers['/v1/me'] = () => problemResponse(500, 'internal');
    await entry.start();
    expect(state().error).toBeInstanceOf(AppError);
    expect(events).toEqual([]);
  });
});

describe('이전에 끝내지 못한 세션(D157)', () => {
  test('다른 요청을 보내기 전에 끝냅니다', async () => {
    const { entry, server, revokePending } = await setUp();
    revokePending.mockImplementation(() => {
      expect(server.count('/v1/app-config')).toBe(0);
      return Promise.resolve();
    });
    await entry.start();
    expect(revokePending).toHaveBeenCalledTimes(1);
    expect(server.count('/v1/app-config')).toBe(1);
  });

  test('3초가 지나도 끝나지 않으면 기다리지 않습니다', async () => {
    const { entry, revokePending, goes } = await setUp();
    jest.useFakeTimers();
    revokePending.mockReturnValue(new Promise(() => undefined));
    const started = entry.start();
    await jest.advanceTimersByTimeAsync(REVOKE_TIME_LIMIT - 1);
    expect(goes()).toBeUndefined();
    await jest.advanceTimersByTimeAsync(1);
    jest.useRealTimers();
    await started;
    expect(goes()).toBe('ready');
  });
});

describe('앱 버전', () => {
  test('낮으면 내 정보를 받지 않고 forceUpdate입니다', async () => {
    const { entry, server, goes } = await setUp({ appVersion: '0.9.9' });
    await entry.start();
    expect(goes()).toBe('forceUpdate');
    expect(server.count('/v1/me')).toBe(0);
  });

  test.each([
    ['ios', 'ready'],
    ['android', 'forceUpdate'],
  ] as const)('%s의 최소 버전을 봅니다', async (platform, expected) => {
    const { entry, answers, goes } = await setUp({ platform });
    answers['/v1/app-config'] = configWith({ ios: '1.0.0', android: '2.0.0' });
    await entry.start();
    expect(goes()).toBe(expected);
  });

  test('빌드 번호는 떼고 견줍니다', async () => {
    const { entry, goes } = await setUp({ appVersion: '1.0.0+1' });
    await entry.start();
    expect(goes()).toBe('ready');
  });

  test('해석할 수 없으면 오류이고 보고합니다', async () => {
    const { entry, state, reporter } = await setUp({ appVersion: 'abc' });
    await entry.start();
    expect(state().error).toBeInstanceOf(UnexpectedError);
    expect(reporter.errors).toEqual([{ errorType: 'InvalidAppVersion' }]);
  });
});

describe('이 기기의 알림과 광고 동의(D157)', () => {
  test('광고 동의는 실행마다 한 번만 거칩니다', async () => {
    const { entry, gather } = await setUp();
    await entry.start();
    await entry.refresh();
    expect(gather).toHaveBeenCalledTimes(1);
  });

  test('광고 동의가 끝나기 전에는 겹친 계산도 ready가 되지 않습니다', async () => {
    const { entry, gather, goes } = await setUp();
    let finish: (result: AdConsentResult) => void = () => undefined;
    gather.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    void entry.start();
    await settleAll();
    void entry.refresh();
    await settleAll();
    expect(goes()).toBeUndefined();
    finish('personalized');
    await settleAll();
    expect(goes()).toBe('ready');
  });

  test('알림을 정하지 않은 기기면 먼저 묻고, 광고 동의는 그 뒤에 거칩니다(AQ4-A1)', async () => {
    const { entry, device, push, thisDevice, server, gather, goes } = await setUp();
    device.notification = { status: 'not_asked' };
    push.isGranted = false;
    await entry.start();
    expect(goes()).toBe('notifyAskRequired');
    expect(gather).not.toHaveBeenCalled();

    await thisDevice.updateNotification({ status: 'disabled' });
    await entry.refresh();
    expect(goes()).toBe('ready');
    expect(gather).toHaveBeenCalledTimes(1);
    expect(server.count('/v1/devices')).toBe(1);
  });

  test('켬인데 OS 권한이 꺼져 있으면 끔으로 저장하고, 실패해도 막지 않습니다(#1699)', async () => {
    const { entry, device, push, answers, goes, server } = await setUp();
    device.notification = { status: 'enabled', time: '07:00' };
    push.isGranted = false;
    answers['/v1/devices/device-1/notification'] = offline;
    await entry.start();
    expect(goes()).toBe('ready');
    await settleAll();
    expect(server.count('/v1/devices/device-1/notification')).toBe(1);
  });

  test('기기를 등록하지 못해도 막지 않습니다', async () => {
    const { entry, answers, goes } = await setUp();
    answers['/v1/devices'] = offline;
    await entry.start();
    expect(goes()).toBe('ready');
  });

  test('프로필이 없으면 기기를 등록하지 않습니다', async () => {
    const { entry, answers, server, goes } = await setUp();
    answers['/v1/me'] = meWith({ hasProfile: false });
    await entry.start();
    expect(goes()).toBe('profileRequired');
    expect(server.count('/v1/devices')).toBe(0);
  });
});

describe('다시 계산', () => {
  test('로그아웃하면 결과를 기다리지 않고 이전 계정을 지우고, 앱 설정은 남깁니다', async () => {
    const { entry, tokens, state, server } = await setUp();
    await entry.start();
    await tokens.signOut();
    expect(state()).toMatchObject({
      isComputing: true,
      snapshot: { entry: 'signedOut', me: null, config: { legal } },
    });
    await settleAll();
    expect(state()).toMatchObject({ isComputing: false, snapshot: { entry: 'signedOut' } });
    expect(server.count('/v1/app-config')).toBe(2);
  });

  test('약관 동의가 필요하다는 응답을 받으면 토큰을 둔 채 다시 계산합니다', async () => {
    const { entry, tokens, answers, goes } = await setUp();
    await entry.start();
    answers['/v1/me'] = meWith({ consentRequired: true });
    tokens.notifyConsentRequired();
    await settleAll();
    expect(goes()).toBe('consentRequired');
    expect(tokens.accessToken).toBe('access');
  });

  test('계산하는 사이 로그아웃하면 늦게 온 내 정보를 버립니다', async () => {
    const { entry, tokens, answers, state } = await setUp();
    const held = heldAnswer(meWith({}));
    answers['/v1/me'] = held.answer;
    void entry.start();
    await settleAll();
    await tokens.signOut();
    held.release();
    await settleAll();
    expect(state().snapshot).toMatchObject({ entry: 'signedOut', me: null });
  });

  test('실패하면 오류를 돌려주고 이전 갈래를 남깁니다', async () => {
    const { entry, answers, goes, state } = await setUp();
    await entry.start();
    answers['/v1/me'] = offline;
    expect(await entry.refresh()).toBeInstanceOf(OfflineError);
    expect(goes()).toBe('ready');
    expect(state().isComputing).toBe(false);
  });

  test('겹치면 마지막에 시작한 계산만 남고, 앞에서 기다리던 쪽도 그 결과를 받습니다', async () => {
    const { entry, answers, state } = await setUp();
    await entry.start();
    const first = heldAnswer(meWith({ accountId: 'old' }));
    answers['/v1/me'] = first.answer;
    const firstRefresh = entry.refresh();
    await settleAll();
    answers['/v1/me'] = meWith({ accountId: 'new' });
    await entry.refresh();
    first.release();
    await firstRefresh;
    expect(state().snapshot?.me?.accountId).toBe('new');
  });

  test('applyMe는 내 정보와 앱 설정을 다시 받지 않습니다', async () => {
    const { entry, server, goes } = await setUp();
    await entry.start();
    expect(await entry.applyMe({ ...member, hasProfile: false })).toBeNull();
    expect(goes()).toBe('profileRequired');
    expect(server.count('/v1/me')).toBe(1);
    expect(server.count('/v1/app-config')).toBe(1);
  });
});

describe('reloadMe', () => {
  test('내 정보만 바꿉니다', async () => {
    const { entry, answers, state } = await setUp();
    await entry.start();
    const before = state().snapshot;
    answers['/v1/me'] = meWith({ accountId: 'reloaded' });
    await entry.reloadMe();
    expect(state().snapshot).toEqual({ ...before, me: { ...member, accountId: 'reloaded' } });
  });

  test('실패하면 이전 값을 두고, 예상 밖 오류만 보고합니다', async () => {
    const { entry, answers, state, reporter } = await setUp();
    await entry.start();
    const before = state();
    answers['/v1/me'] = offline;
    await entry.reloadMe();
    expect(reporter.errors).toEqual([]);
    answers['/v1/me'] = () => Promise.reject(new RangeError('예상 밖'));
    await entry.reloadMe();
    expect(reporter.errors).toEqual([{ errorType: 'RangeError' }]);
    expect(state()).toBe(before);
  });

  test('로그아웃 상태면 묻지 않습니다', async () => {
    const { entry, server } = await setUp({ isSignedIn: false });
    await entry.start();
    await entry.reloadMe();
    expect(server.count('/v1/me')).toBe(0);
  });

  test('받는 사이 다시 계산하면 결과를 버립니다', async () => {
    const { entry, answers, state } = await setUp();
    await entry.start();
    const held = heldAnswer(meWith({ accountId: 'reloaded' }));
    answers['/v1/me'] = held.answer;
    const reloading = entry.reloadMe();
    await settleAll();
    answers['/v1/me'] = meWith({ accountId: 'computed' });
    await entry.refresh();
    held.release();
    await reloading;
    expect(state().snapshot?.me?.accountId).toBe('computed');
  });
});
