import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, ProblemError } from '@/core/api/app-error';
import { createTimezoneSync } from '@/features/profile/application/timezone-sync';

function setUp(options: {
  device: string | null;
  profile?: string | null;
  failure?: Error;
  isReady?: boolean;
}) {
  let profile = options.profile === undefined ? 'Asia/Seoul' : options.profile;
  let { failure } = options;
  const sent: string[] = [];
  const reporter = new FakeCrashReporter();
  const sync = createTimezoneSync({
    isReady: () => options.isReady ?? true,
    readProfileTimezone: () => Promise.resolve(profile),
    deviceTimezone: () => options.device,
    updateProfileTimezone: (timezone) => {
      sent.push(timezone);
      if (failure) {
        const error = failure;
        failure = undefined;
        return Promise.reject(error);
      }
      profile = timezone;
      return Promise.resolve();
    },
    reporter,
  });
  return { sync, sent, reporter };
}

test.each([
  ['다른 시간대', 'America/Los_Angeles', 'Asia/Seoul'],
  ['UTC와의 차이는 같지만 이름이 다른 시간대', 'Asia/Tokyo', 'Asia/Seoul'],
  ['사본이 없을 때', 'Asia/Seoul', null],
])('%s: 한 번 보내고, 다시 불러도 보내지 않습니다', async (_, device, profile) => {
  const { sync, sent } = setUp({ device, profile });

  await sync();
  await sync();

  expect(sent).toEqual([device]);
});

test.each([
  ['같은 시간대', { device: 'Asia/Seoul' }],
  ['기기 시간대를 읽지 못함', { device: null }],
  ['준비되지 않음', { device: 'Asia/Tokyo', isReady: false }],
])('%s: 보내지 않습니다', async (_, options) => {
  const { sync, sent } = setUp(options);

  await sync();

  expect(sent).toEqual([]);
});

test('동시에 불러도 한 번만 보냅니다', async () => {
  const { sync, sent } = setUp({ device: 'Asia/Tokyo' });

  await Promise.all([sync(), sync()]);

  expect(sent).toHaveLength(1);
});

test('실패해도 던지지 않고 다음에 다시 보냅니다. 연결 오류는 보고하지 않습니다', async () => {
  const unavailable = new ProblemError({
    code: 'server.unavailable',
    status: 503,
    fieldErrors: [],
    traceId: '',
  });
  for (const [failure, reported] of [
    [unavailable, [503]],
    [new OfflineError(), []],
  ] as const) {
    const { sync, sent, reporter } = setUp({ device: 'Asia/Tokyo', failure });

    await sync();
    await sync();

    expect(sent).toHaveLength(2);
    expect(reporter.errors.map((error) => error.status)).toEqual(reported);
  }
});
