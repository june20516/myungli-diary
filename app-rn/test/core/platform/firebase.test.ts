import type * as AppCheck from '@react-native-firebase/app-check';
import type * as Crashlytics from '@react-native-firebase/crashlytics';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { crashSummaryOf, reportError } from '@/core/platform/crash-reporter';
import {
  APP_CHECK_TIMEOUT_MS,
  createAppCheckTokenSource,
} from '@/core/platform/firebase-app-check';
import { createFirebaseCrashReporter } from '@/core/platform/firebase-crash-reporter';
import { startFirebase } from '@/core/platform/firebase-setup';
import { installGlobalErrorHandlers } from '@/core/platform/global-error-handlers';

const mockCrashlytics = {
  recordError: jest.fn(),
  setAttribute: jest.fn(),
  setUserId: jest.fn(),
  log: jest.fn(),
};
const mockUpdates = { isEmbeddedLaunch: true, updateId: null as string | null };
const mockAppCheck = { initializeAppCheck: jest.fn(), getToken: jest.fn() };

jest.mock('expo-updates', () => ({
  __esModule: true,
  get isEmbeddedLaunch() {
    return mockUpdates.isEmbeddedLaunch;
  },
  get updateId() {
    return mockUpdates.updateId;
  },
}));
jest.mock('@react-native-firebase/app', () => ({ getApp: () => 'app' }));
jest.mock('@react-native-firebase/crashlytics', (): Partial<typeof Crashlytics> => ({
  getCrashlytics: jest.fn(),
  recordError: (_, ...args) => mockCrashlytics.recordError(...args) as undefined,
  setAttribute: (_, name, value) => mockCrashlytics.setAttribute(name, value) as Promise<null>,
  setUserId: (_, id) => mockCrashlytics.setUserId(id) as Promise<null>,
  log: (_, message) => mockCrashlytics.log(message) as undefined,
}));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: (app: unknown, options: unknown): unknown =>
    mockAppCheck.initializeAppCheck(app, options),
  getToken: (appCheck: AppCheck.AppCheck): unknown => mockAppCheck.getToken(appCheck),
  ReactNativeFirebaseAppCheckProvider: class {
    options: unknown;
    configure(options: unknown) {
      this.options = options;
    }
  },
}));

const mockExtra = { crashlyticsSelfTest: false };
jest.mock('@/core/platform/app-extra', () => ({
  get appExtra() {
    return mockExtra;
  },
}));

const SECRET = '하늘 1990-05-15';
const ACCOUNT_ID = '0b7c2f1e-3d4a-4b5c-8d9e-0f1a2b3c4d5e';
const flush = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  jest.resetAllMocks();
});

describe('createFirebaseCrashReporter', () => {
  test('요약과 코드 위치만 보냅니다', () => {
    reportError(createFirebaseCrashReporter(), new TypeError(SECRET));

    const [error, title] = mockCrashlytics.recordError.mock.calls[0] as [Error, string];
    expect(title).toBe('TypeError');
    expect(error.message).toBe('CrashSummary(errorType: TypeError)');
    expect(error.stack).toMatch(/^Error\n\s+at /);
    expect(error.stack).not.toContain(SECRET);
  });

  test('계정 id는 UUID만, 화면은 IA 화면 id만 보냅니다', () => {
    const reporter = createFirebaseCrashReporter();

    reporter.setUser(ACCOUNT_ID);
    reporter.setUser('honorific@example.com');
    reporter.setUser(null);
    reporter.breadcrumb('today');
    reporter.breadcrumb(SECRET);

    expect(mockCrashlytics.setUserId.mock.calls).toEqual([[ACCOUNT_ID], [''], ['']]);
    expect(mockCrashlytics.log.mock.calls).toEqual([['screen: today']]);
  });

  test('실행 중인 업데이트를 붙입니다', () => {
    createFirebaseCrashReporter();
    Object.assign(mockUpdates, { isEmbeddedLaunch: false, updateId: ACCOUNT_ID });
    createFirebaseCrashReporter();

    expect(mockCrashlytics.setAttribute.mock.calls).toEqual([
      ['updateId', 'embedded'],
      ['updateId', ACCOUNT_ID],
    ]);
  });

  test('SDK가 실패해도 던지지 않습니다', async () => {
    mockCrashlytics.recordError.mockImplementation(() => {
      throw new Error('동기 실패');
    });
    mockCrashlytics.setUserId.mockRejectedValue(new Error('비동기 실패'));
    const reporter = createFirebaseCrashReporter();

    reporter.record(crashSummaryOf(new Error()), '');
    reporter.setUser(null);

    await expect(flush()).resolves.toBeUndefined();
  });
});

describe('installGlobalErrorHandlers', () => {
  const globals = globalThis as unknown as { __DEV__: boolean; HermesInternal?: unknown };
  const originalHandler = ErrorUtils.getGlobalHandler();

  afterEach(() => {
    globals.__DEV__ = true;
    delete globals.HermesInternal;
    ErrorUtils.setGlobalHandler(originalHandler);
  });

  test.each([
    ['debug', true, 1],
    ['release', false, 0],
  ])('%s: 요약을 보고하고, 원본을 앞선 handler에 넘기는 횟수는 다릅니다', (_, dev, passed) => {
    const previous = jest.fn();
    const reporter = new FakeCrashReporter();
    globals.__DEV__ = dev;
    ErrorUtils.setGlobalHandler(previous);
    installGlobalErrorHandlers(reporter);

    ErrorUtils.getGlobalHandler()(new TypeError(SECRET), true);

    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
    expect(previous).toHaveBeenCalledTimes(passed);
  });

  test('release에서는 잡지 않은 Promise 실패도 요약만 보고합니다', () => {
    const enablePromiseRejectionTracker = jest.fn();
    const reporter = new FakeCrashReporter();
    globals.__DEV__ = false;
    globals.HermesInternal = { enablePromiseRejectionTracker };
    installGlobalErrorHandlers(reporter);

    const [{ onUnhandled }] = enablePromiseRejectionTracker.mock.calls[0] as [
      { onUnhandled: (id: number, error: unknown) => void },
    ];
    onUnhandled(1, new RangeError(SECRET));

    expect(reporter.errors).toEqual([{ errorType: 'RangeError' }]);
  });
});

describe('createAppCheckTokenSource', () => {
  const reporter = new FakeCrashReporter();
  const providerOf = () => {
    const [, options] = mockAppCheck.initializeAppCheck.mock.calls[0] as [
      unknown,
      { provider: { options: unknown } },
    ];
    return options.provider.options;
  };

  test('debug 토큰이 있으면 debug, 없으면 기기 증명입니다', () => {
    createAppCheckTokenSource('debug-token', reporter);
    expect(providerOf()).toEqual({
      android: { provider: 'debug', debugToken: 'debug-token' },
      apple: { provider: 'debug', debugToken: 'debug-token' },
    });

    mockAppCheck.initializeAppCheck.mockClear();
    createAppCheckTokenSource(undefined, reporter);
    expect(providerOf()).toEqual({
      android: { provider: 'playIntegrity' },
      apple: { provider: 'deviceCheck' },
    });
  });

  test('토큰을 읽고, SDK가 실패하면 null입니다', async () => {
    const readToken = createAppCheckTokenSource(undefined, reporter);

    mockAppCheck.getToken.mockResolvedValueOnce({ token: 'token-1' });
    expect(await readToken()).toBe('token-1');
    mockAppCheck.getToken.mockRejectedValueOnce(new Error('실패'));
    expect(await readToken()).toBeNull();
  });

  test('시간 안에 오지 않으면 null입니다', async () => {
    jest.useFakeTimers();
    mockAppCheck.getToken.mockReturnValue(new Promise(() => undefined));

    const token = createAppCheckTokenSource(undefined, reporter)();
    await jest.advanceTimersByTimeAsync(APP_CHECK_TIMEOUT_MS);

    expect(await token).toBeNull();
    jest.useRealTimers();
  });

  test('켜지 못하면 보고하고 늘 null입니다', async () => {
    mockAppCheck.initializeAppCheck.mockImplementation(() => {
      throw new TypeError('실패');
    });
    const failed = new FakeCrashReporter();

    expect(await createAppCheckTokenSource(undefined, failed)()).toBeNull();
    expect(failed.errors).toEqual([{ errorType: 'TypeError' }]);
  });
});

test.each([
  [false, []],
  [true, ['CrashlyticsSelfTest']],
])(
  'startFirebase는 보고 경로를 시험하는 빌드(%s)에서만 시험 오류를 보고합니다',
  (enabled, titles) => {
    const originalHandler = ErrorUtils.getGlobalHandler();
    mockExtra.crashlyticsSelfTest = enabled;

    startFirebase();

    expect(mockCrashlytics.recordError.mock.calls.map(([, title]: unknown[]) => title)).toEqual(
      titles,
    );
    expect(ErrorUtils.getGlobalHandler()).not.toBe(originalHandler);
    ErrorUtils.setGlobalHandler(originalHandler);
  },
);
