import type { components } from '@/core/api/gen/schema';
import {
  createInsightService,
  type MeSource,
} from '@/features/monetization/application/insight-service';

type Schemas = components['schemas'];
type Insight = Schemas['Insight'];

const HOUR = 60 * 60 * 1000;
const none: Insight = { active: false };
const until = (ms: number): Insight => ({
  active: true,
  source: 'rewarded_ad',
  expiresAt: new Date(Date.now() + ms).toISOString(),
});

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

function setUp(mine: Insight, answer: Insight = none, advances = true) {
  let me = { accountId: 'a', insight: mine } as Schemas['Me'] | null;
  const listeners = new Set<() => void>();
  const source: MeSource = {
    read: () => me,
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  const service = createInsightService({
    accountId: 'a',
    me: source,
    entitlements: { fetch: () => Promise.resolve({ adFree: { active: false }, insight: answer }) },
    clock: { now: () => new Date(), advances },
  });
  return {
    service,
    current: service.current.getState,
    signOut: () => {
      me = null;
      for (const listener of listeners) listener();
    },
  };
}

test('끝나는 때에 스스로 없어집니다', async () => {
  const { current } = setUp(until(2 * HOUR));
  await jest.advanceTimersByTimeAsync(2 * HOUR - 1);
  expect(current()).not.toBeNull();
  await jest.advanceTimersByTimeAsync(1);
  expect(current()).toBeNull();
});

test('타이머의 상한보다 긴 기간도 끝날 때까지 남습니다', async () => {
  const { current } = setUp(until(30 * 24 * HOUR));
  await jest.advanceTimersByTimeAsync(30 * 24 * HOUR - 1);
  expect(current()).not.toBeNull();
  await jest.advanceTimersByTimeAsync(1);
  expect(current()).toBeNull();
});

test('물어서 받은 권한이 남고, 권한이 없다는 답은 남지 않습니다', async () => {
  const granted = until(HOUR);
  const found = setUp(none, granted);
  await expect(found.service.ask()).resolves.toBe(true);
  expect(found.current()).toEqual(granted);

  const missing = setUp(none);
  await expect(missing.service.ask()).resolves.toBe(false);
  expect(missing.current()).toBeNull();
});

test('로그아웃하면 없어지고, 멈추면 타이머가 남지 않습니다', () => {
  const { service, current, signOut } = setUp(until(HOUR));
  signOut();
  expect(current()).toBeNull();
  service.stop();
  expect(jest.getTimerCount()).toBe(0);
});

test('멈춘 시계에서는 기다리지 않습니다', () => {
  setUp(until(HOUR), none, false);
  expect(jest.getTimerCount()).toBe(0);
});
