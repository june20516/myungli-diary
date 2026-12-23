import { getTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { AppState, type AppStateStatus } from 'react-native';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { createUmpAdConsent, UPDATE_TIMEOUT_MS } from '@/core/platform/ump-ad-consent';

jest.mock('expo-tracking-transparency', () => ({ getTrackingPermissionsAsync: jest.fn() }));

type Status = 'NOT_REQUIRED' | 'REQUIRED' | 'OBTAINED';

let reporter: FakeCrashReporter;
/** SDK를 부른 순서. */
let calls: string[];
beforeEach(() => {
  reporter = new FakeCrashReporter();
  calls = [];
  setTracking(true);
  setAppState('active');
});

/** 시험의 `AppState.currentState`는 가짜 함수라 값으로 바꿉니다. */
const setAppState = (state: AppStateStatus) => {
  Object.assign(AppState, { currentState: state });
};
const setTracking = (granted: boolean) =>
  jest
    .mocked(getTrackingPermissionsAsync)
    .mockResolvedValue({ granted } as Awaited<ReturnType<typeof getTrackingPermissionsAsync>>);

function open(
  platform: 'ios' | 'android',
  { status = 'NOT_REQUIRED', after = status }: { status?: Status; after?: Status } = {},
) {
  const ump = {
    requestInfoUpdate: jest.fn(() => {
      calls.push('update');
      return Promise.resolve({ status });
    }),
    loadAndShowConsentFormIfRequired: jest.fn(() => {
      calls.push('form');
      return Promise.resolve({ status: after });
    }),
  };
  return { ump, consent: createUmpAdConsent({ ump, platform, reporter }) };
}

const flush = () => jest.advanceTimersByTimeAsync(0);

test('동의가 필요 없는 지역이면 맞춤 광고이고, Android는 ATT를 읽지 않습니다', async () => {
  await expect(open('android').consent.gather()).resolves.toBe('personalized');
  expect(calls).toEqual(['update', 'form']);
  expect(getTrackingPermissionsAsync).not.toHaveBeenCalled();
});

test('동의 창에서 고른 지역은 고른 값을 알 수 없어 비맞춤으로 봅니다', async () => {
  const { consent } = open('android', { status: 'REQUIRED', after: 'OBTAINED' });
  await expect(consent.gather()).resolves.toBe('nonPersonalized');
});

test('iOS는 ATT도 허용해야 맞춤 광고입니다(A101)', async () => {
  await expect(open('ios').consent.gather()).resolves.toBe('personalized');
  setTracking(false);
  await expect(open('ios').consent.gather()).resolves.toBe('nonPersonalized');
});

test('ATT를 읽지 못해도 던지지 않습니다', async () => {
  jest.mocked(getTrackingPermissionsAsync).mockRejectedValue(new TypeError('비밀'));
  await expect(open('ios').consent.gather()).resolves.toBe('nonPersonalized');
  expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
});

test('창이 뜰 때만, 뜨기 직전에 beforeWindow를 부르고 기다립니다(D157 ⑦)', async () => {
  const beforeWindow = jest.fn(async () => {
    await Promise.resolve();
    calls.push('before');
  });
  await open('android', { status: 'REQUIRED' }).consent.gather({ beforeWindow });
  expect(calls).toEqual(['update', 'before', 'form']);
  await open('android').consent.gather({ beforeWindow });
  expect(beforeWindow).toHaveBeenCalledTimes(1);
});

test('SDK 실패는 어느 단계였는지만 보고하고 비맞춤입니다(D157 ①)', async () => {
  const update = open('android');
  update.ump.requestInfoUpdate.mockRejectedValue(new Error('비밀'));
  await expect(update.consent.gather()).resolves.toBe('nonPersonalized');
  expect(calls).toEqual([]);

  const form = open('android');
  form.ump.loadAndShowConsentFormIfRequired.mockRejectedValue(new Error('비밀'));
  await expect(form.consent.gather()).resolves.toBe('nonPersonalized');
  expect(reporter.errors).toEqual([
    { errorType: 'UmpFailure', code: 'ump.update' },
    { errorType: 'UmpFailure', code: 'ump.form' },
  ]);
});

describe('기다리기', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('동의 정보가 제때 오지 않으면 창 없이 비맞춤입니다', async () => {
    const { ump, consent } = open('android');
    ump.requestInfoUpdate.mockReturnValue(new Promise(() => undefined));
    const done = jest.fn();
    void consent.gather().then(done);
    await jest.advanceTimersByTimeAsync(UPDATE_TIMEOUT_MS - 1);
    expect(done).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(done).toHaveBeenCalledWith('nonPersonalized');
    expect(calls).toEqual([]);
    expect(reporter.errors).toEqual([{ errorType: 'UmpFailure', code: 'ump.update.timeout' }]);
  });

  test('iOS는 앱이 앞에 온 뒤 창을 부르고, Android는 기다리지 않습니다', async () => {
    setAppState('inactive');
    const listen = jest.spyOn(AppState, 'addEventListener');
    await open('android').consent.gather();
    expect(listen).not.toHaveBeenCalled();

    calls = [];
    const gathered = open('ios').consent.gather();
    await flush();
    expect(calls).toEqual(['update']);
    const changed = listen.mock.lastCall?.[1];
    changed?.('background');
    await flush();
    expect(calls).toEqual(['update']);
    changed?.('active');
    await expect(gathered).resolves.toBe('personalized');
    expect(calls).toEqual(['update', 'form']);
  });
});
