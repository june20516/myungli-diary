import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { type AppError, OfflineError, UnexpectedError } from '@/core/api/app-error';
import type { RewardedResult } from '@/core/platform/ads';
import {
  createEvidenceUnlock,
  type EvidenceStatus,
  GRANT_INTERVAL_MS,
  GRANT_TIMEOUT_MS,
} from '@/features/depth/application/evidence-unlock';

const locked: EvidenceStatus = { access: 'locked', canWatchAd: true };

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

const wait = (ms = 0) => jest.advanceTimersByTimeAsync(ms);

/** 밖에서 끝내는 약속. */
function gate<T>() {
  let open: (value: T) => void = () => undefined;
  let fail: (error: unknown) => void = () => undefined;
  const promise = new Promise<T>((resolve, reject) => {
    open = resolve;
    fail = reject;
  });
  return { promise, open, fail };
}

const earned: RewardedResult = { kind: 'earned', reward: { adUnit: 'unit', item: 'insight' } };
type Options = Parameters<typeof createEvidenceUnlock>[0];

/** 시트 하나를 열고 광고를 불러 둡니다. 기본은 광고를 끝까지 보고, 권한은 없고, 다시 받으면 열립니다. */
async function openSheet(change: Partial<Options> & { ad?: RewardedResult } = {}) {
  const { ad = earned, ...options } = change;
  const reporter = new FakeCrashReporter();
  const failures: (AppError | null)[] = [];
  const show = jest.fn(() => Promise.resolve(ad));
  const calls = {
    loadAd: jest.fn(options.loadAd ?? (() => Promise.resolve({ show }))),
    askInsight: jest.fn(options.askInsight ?? (() => Promise.resolve(false))),
    reload: jest.fn(options.reload ?? (() => Promise.resolve('unlocked' as const))),
    onUnlocked: jest.fn(),
  };
  const unlock = createEvidenceUnlock({ status: locked, reporter, ...options, ...calls });
  const states = [unlock.store.getState()];
  unlock.store.subscribe((state) => states.push(state));
  const close = unlock.start((error) => failures.push(error));
  await wait();
  return {
    ...calls,
    show,
    unlock,
    states,
    failures,
    reporter,
    close,
    state: unlock.store.getState,
  };
}

const ready = { access: 'locked', isAdReady: true };
const noAd = { access: 'lockedNoAd' };
const unlocked = { access: 'unlocked' };
/** 차례로 답하고, 다 쓰면 마지막 답을 되풀이합니다. */
const answers =
  (...values: (boolean | Error)[]) =>
  () => {
    const value = values.length > 1 ? values.shift() : values[0];
    return value instanceof Error ? Promise.reject(value) : Promise.resolve(value === true);
  };

describe('열 때', () => {
  test('이미 열린 응답이면 광고도 권한도 묻지 않고 열렸다고 알립니다', async () => {
    const sheet = await openSheet({ status: { access: 'unlocked', canWatchAd: true } });
    expect(sheet.states).toEqual([unlocked]);
    expect(sheet.loadAd).not.toHaveBeenCalled();
    expect(sheet.askInsight).not.toHaveBeenCalled();
    expect(sheet.onUnlocked).toHaveBeenCalledTimes(1);
  });

  test('잠겼으면 광고를 불러 두고 버튼을 켭니다', async () => {
    expect((await openSheet()).state()).toEqual(ready);
  });

  test('볼 광고가 없으면 버튼을 끕니다', async () => {
    const sheet = await openSheet({ loadAd: () => Promise.resolve(null) });
    expect(sheet.state()).toEqual(noAd);
  });

  test('광고를 불러오지 못해도 버튼을 끕니다. 예상 밖 오류만 보고합니다', async () => {
    const offline = await openSheet({ loadAd: () => Promise.reject(new OfflineError()) });
    expect(offline.state()).toEqual(noAd);
    expect(offline.reporter.errors).toEqual([]);

    const broken = await openSheet({ loadAd: () => Promise.reject(new TypeError()) });
    expect(broken.state()).toEqual(noAd);
    expect(broken.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });

  test('권한이 이미 있으면 다시 받아 엽니다', async () => {
    const sheet = await openSheet({ askInsight: answers(true) });
    expect(sheet.reload).toHaveBeenCalledTimes(1);
    expect(sheet.state()).toEqual(unlocked);
    expect(sheet.onUnlocked).toHaveBeenCalledTimes(1);
  });

  test('권한이 있다는데 다시 받은 응답이 잠겨 있으면 알리지 않고 되풀이하지 않습니다', async () => {
    const sheet = await openSheet({
      askInsight: answers(true),
      reload: () => Promise.resolve('locked'),
    });
    await wait(GRANT_TIMEOUT_MS);
    expect(sheet.state()).toEqual(ready);
    expect(sheet.reload).toHaveBeenCalledTimes(1);
    expect(sheet.failures).toEqual([]);
  });

  test('권한을 묻다 난 예상 밖 오류는 보고만 합니다', async () => {
    const sheet = await openSheet({ askInsight: answers(new TypeError()) });
    expect(sheet.state()).toEqual(ready);
    expect(sheet.failures).toEqual([]);
    expect(sheet.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });
});

describe('광고를 끝까지 보면', () => {
  test('권한이 생길 때까지 2초마다 묻고, 생기면 다시 받아 엽니다', async () => {
    const sheet = await openSheet({ askInsight: answers(false, false, new OfflineError(), true) });
    const watching = sheet.unlock.watchAd();
    await wait();
    expect(sheet.state()).toEqual({ access: 'unlocking' });
    await wait(GRANT_INTERVAL_MS * 3 - 1);
    expect(sheet.askInsight).toHaveBeenCalledTimes(3);
    await wait(1);
    await watching;
    expect(sheet.states).toEqual([
      ...[{ access: 'locked' }, ready, { access: 'locked' }, { access: 'unlocking' }],
      ...[{ access: 'unlocking', isRefreshing: true }, unlocked],
    ]);
    expect(sheet.onUnlocked).toHaveBeenCalledTimes(1);
    expect(sheet.failures).toEqual([]);

    await wait(GRANT_TIMEOUT_MS);
    expect(sheet.askInsight).toHaveBeenCalledTimes(4);
  });

  test('30초 안에 권한이 없으면 알리고 다시 잠급니다', async () => {
    const sheet = await openSheet();
    const watching = sheet.unlock.watchAd();
    await wait(GRANT_TIMEOUT_MS - 1);
    expect(sheet.failures).toEqual([]);
    await wait(1);
    await watching;
    expect(sheet.failures).toEqual([null]);
    expect(sheet.state()).toEqual(ready);
    expect(sheet.reload).not.toHaveBeenCalled();
    expect(sheet.loadAd).toHaveBeenCalledTimes(2);
  });

  test('요청이 늦어도 30초에 끝나고, 늦은 답은 버리고 더 묻지 않습니다', async () => {
    const late = gate<boolean>();
    let asked = 0;
    const sheet = await openSheet({
      askInsight: () => (asked++ === 0 ? Promise.resolve(false) : late.promise),
    });
    void sheet.unlock.watchAd();
    await wait(GRANT_TIMEOUT_MS);
    expect(sheet.failures).toEqual([null]);
    late.open(false);
    await wait(GRANT_TIMEOUT_MS);
    expect(sheet.askInsight).toHaveBeenCalledTimes(2);
    expect(sheet.state()).toEqual(ready);
  });

  test('권한을 묻다 예상 밖 오류가 나면 보고하고 알립니다', async () => {
    const sheet = await openSheet({ askInsight: answers(false, new TypeError()) });
    void sheet.unlock.watchAd();
    await wait(GRANT_INTERVAL_MS);
    expect(sheet.failures).toEqual([expect.any(UnexpectedError)]);
    expect(sheet.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
    expect(sheet.state()).toEqual(ready);
  });

  test('권한이 생겼는데 다시 받은 응답이 잠겨 있으면 알리고 다시 잠급니다', async () => {
    const sheet = await openSheet({
      askInsight: answers(false, true),
      reload: () => Promise.resolve('locked'),
    });
    void sheet.unlock.watchAd();
    await wait(GRANT_INTERVAL_MS);
    expect(sheet.failures).toEqual([null]);
    expect(sheet.state()).toEqual(ready);
  });

  test('다시 받지 못하면 시트에 오류를 보이고, 다시 시도하면 엽니다', async () => {
    const error = new OfflineError();
    let tries = 0;
    const sheet = await openSheet({
      askInsight: answers(false, true),
      reload: () => (tries++ === 0 ? Promise.reject(error) : Promise.resolve('unlocked')),
    });
    void sheet.unlock.watchAd();
    await wait(GRANT_INTERVAL_MS);
    expect(sheet.state()).toEqual({ access: 'unlocking', refreshError: error });
    expect(sheet.failures).toEqual([]);

    await sheet.unlock.retry();
    expect(sheet.state()).toEqual(unlocked);
  });
});

describe('광고를 끝까지 보지 못하면', () => {
  test('닫았으면 알리지 않고 새 광고를 불러 둡니다', async () => {
    const sheet = await openSheet({ ad: { kind: 'dismissed' } });
    await sheet.unlock.watchAd();
    expect(sheet.state()).toEqual(ready);
    expect(sheet.failures).toEqual([]);
    expect(sheet.askInsight).toHaveBeenCalledTimes(1);
    expect(sheet.loadAd).toHaveBeenCalledTimes(2);
  });

  test('표시하지 못했으면 알립니다', async () => {
    const error = new OfflineError();
    const sheet = await openSheet({ ad: { kind: 'failed', error } });
    await sheet.unlock.watchAd();
    expect(sheet.failures).toEqual([error]);
    expect(sheet.state()).toEqual(ready);
  });

  test('광고를 보이다 난 예상 밖 오류는 보고하고 알립니다', async () => {
    const show = () => Promise.reject(new TypeError());
    const sheet = await openSheet({ loadAd: () => Promise.resolve({ show }) });
    await sheet.unlock.watchAd();
    expect(sheet.failures).toEqual([expect.any(UnexpectedError)]);
    expect(sheet.reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });
});

test('광고를 보는 동안 다시 눌러도 한 번만 보입니다', async () => {
  const shown = gate<RewardedResult>();
  const show = jest.fn(() => shown.promise);
  const sheet = await openSheet({ loadAd: () => Promise.resolve({ show }) });
  void sheet.unlock.watchAd();
  void sheet.unlock.watchAd();
  expect(sheet.state()).toEqual({ access: 'locked' });
  expect(show).toHaveBeenCalledTimes(1);
});

describe('다른 길로 열리면', () => {
  const opened: EvidenceStatus = { access: 'unlocked', canWatchAd: true };

  test('따라 열리고, 확인 중이었으면 묻기를 멈춥니다', async () => {
    const sheet = await openSheet();
    const watching = sheet.unlock.watchAd();
    await wait(GRANT_INTERVAL_MS);
    sheet.unlock.follow(opened);
    await watching;
    await wait(GRANT_TIMEOUT_MS);
    expect(sheet.state()).toEqual(unlocked);
    expect(sheet.askInsight).toHaveBeenCalledTimes(2);
    expect(sheet.onUnlocked).toHaveBeenCalledTimes(1);
    expect(sheet.failures).toEqual([]);
  });

  test('광고를 보는 중이었으면 끝까지 봐도 다시 확인하지 않습니다', async () => {
    const shown = gate<RewardedResult>();
    const sheet = await openSheet({
      loadAd: () => Promise.resolve({ show: () => shown.promise }),
    });
    const watching = sheet.unlock.watchAd();
    sheet.unlock.follow(opened);
    shown.open(earned);
    await watching;
    expect(sheet.state()).toEqual(unlocked);
    expect(sheet.askInsight).toHaveBeenCalledTimes(1);
  });

  test('열린 뒤에는 응답이 다시 잠겨도 열린 채입니다(D132)', async () => {
    const sheet = await openSheet({ status: opened });
    sheet.unlock.follow(locked);
    expect(sheet.state()).toEqual(unlocked);
  });
});

describe('광고로 풀 수 없는 응답이면(A141 ④)', () => {
  const pastDay: EvidenceStatus = { access: 'locked', canWatchAd: false };

  test('광고도 권한도 묻지 않고 버튼을 끕니다. 다시 풀 수 있게 되면 불러 둡니다', async () => {
    const sheet = await openSheet({ status: pastDay });
    expect(sheet.state()).toEqual(noAd);
    expect(sheet.loadAd).not.toHaveBeenCalled();
    expect(sheet.askInsight).not.toHaveBeenCalled();
    sheet.unlock.follow(locked);
    await wait();
    expect(sheet.state()).toEqual(ready);
  });

  test('불러 둔 뒤에 날이 바뀌면 버튼을 끄고, 눌러도 보이지 않습니다', async () => {
    const sheet = await openSheet();
    sheet.unlock.follow(pastDay);
    expect(sheet.state()).toEqual(noAd);
    await sheet.unlock.watchAd();
    expect(sheet.show).not.toHaveBeenCalled();
  });

  test('광고를 보는 동안 날이 바뀌면, 닫아도 새 광고를 불러 두지 않습니다', async () => {
    const shown = gate<RewardedResult>();
    const sheet = await openSheet({
      loadAd: () => Promise.resolve({ show: () => shown.promise }),
    });
    const watching = sheet.unlock.watchAd();
    sheet.unlock.follow(pastDay);
    shown.open({ kind: 'dismissed' });
    await watching;
    expect(sheet.state()).toEqual(noAd);
    expect(sheet.loadAd).toHaveBeenCalledTimes(1);
  });
});

test('시트를 닫으면 묻기를 멈추고 아무것도 알리지 않습니다', async () => {
  const sheet = await openSheet();
  void sheet.unlock.watchAd();
  await wait(GRANT_INTERVAL_MS);
  sheet.close();
  await wait(GRANT_TIMEOUT_MS * 2);
  expect(sheet.askInsight).toHaveBeenCalledTimes(2);
  expect(sheet.failures).toEqual([]);
  expect(jest.getTimerCount()).toBe(0);
});
