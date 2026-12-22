import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, ProblemError, UnexpectedError } from '@/core/api/app-error';
import {
  crashSummaryOf,
  guardUnexpected,
  MissingDictionaryEntry,
  reportUnlessAppError,
  stackFramesOf,
} from '@/core/platform/crash-reporter';

const SECRET = '하늘 1990-05-15';
const problem = (code: string) =>
  new ProblemError({ code, status: 503, fieldErrors: [], traceId: 'trace-1' });

let reporter: FakeCrashReporter;
beforeEach(() => {
  reporter = new FakeCrashReporter();
});

describe('crashSummaryOf', () => {
  test.each([
    [
      problem('diary.not_found'),
      { errorType: 'ProblemError', code: 'diary.not_found', status: 503 },
    ],
    [problem(SECRET), { errorType: 'ProblemError', status: 503 }],
    [
      new MissingDictionaryEntry('tag.hwagae'),
      { errorType: 'MissingDictionaryEntry', code: 'tag.hwagae' },
    ],
    [new MissingDictionaryEntry(SECRET), { errorType: 'MissingDictionaryEntry' }],
    [new TypeError(SECRET), { errorType: 'TypeError' }],
    [Object.assign(new Error(), { name: SECRET }), { errorType: 'Error' }],
    [SECRET, { errorType: 'string' }],
  ])('안전한 값만 담습니다: %#', (error, expected) => {
    expect(crashSummaryOf(error)).toEqual(expected);
  });
});

describe('stackFramesOf', () => {
  test('message를 빼고 코드 위치만 남깁니다', () => {
    const message = `${SECRET}\n    at 저녁에 쓴 줄\n    at 일기 (본문:1:2)`;
    const error = new Error(message);
    error.stack = [
      `Error: ${message}`,
      '    at save (address at index.android.bundle:1:2345)',
      '    at anonymous (native)',
      '    at http://localhost:47391/index.bundle:10:20',
    ].join('\n');

    expect(stackFramesOf(error)).toBe(
      '    at save (address at index.android.bundle:1:2345)\n' +
        '    at http://localhost:47391/index.bundle:10:20',
    );
  });

  test('Error가 아니면 비어 있습니다', () => {
    expect(stackFramesOf(SECRET)).toBe('');
  });
});

describe('guardUnexpected', () => {
  test('성공하면 값을 돌려줍니다', async () => {
    await expect(guardUnexpected(reporter, () => Promise.resolve(7))).resolves.toBe(7);
    expect(reporter.errors).toEqual([]);
  });

  test('AppError는 그대로 던지고 보고하지 않습니다', async () => {
    const offline = new OfflineError();

    await expect(guardUnexpected(reporter, () => Promise.reject(offline))).rejects.toBe(offline);
    expect(reporter.errors).toEqual([]);
  });

  test('그 밖의 오류는 요약만 보고하고 UnexpectedError로 바꿉니다', async () => {
    const cause = new TypeError(SECRET);

    await expect(guardUnexpected(reporter, () => Promise.reject(cause))).rejects.toMatchObject({
      name: 'UnexpectedError',
      cause,
    });
    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
  });
});

test.each([
  [new OfflineError(), []],
  [problem('billing.provider_unavailable'), []],
  [new UnexpectedError(new RangeError(SECRET)), [{ errorType: 'RangeError' }]],
  [new TypeError(SECRET), [{ errorType: 'TypeError' }]],
])('reportUnlessAppError는 예상 밖 오류만 보고합니다: %#', (error, expected) => {
  reportUnlessAppError(reporter, error);

  expect(reporter.errors).toEqual(expected);
});
