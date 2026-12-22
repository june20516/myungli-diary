import {
  type AppError,
  OfflineError,
  ProblemError,
  TimeoutError,
  UnexpectedError,
} from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';
import { errorMessage } from '@/core/l10n/problem-messages';

const { ko, en } = messagesByLanguage;

const problem = (code: string, status: number) =>
  new ProblemError({ code, status, fieldErrors: [], traceId: 't1' });

test.each<[string, AppError, string]>([
  ['연결 안 됨', new OfflineError(), ko.errorOffline],
  ['시간 초과', new TimeoutError(), ko.errorTimeout],
  ['예상 밖 오류', new UnexpectedError('x'), ko.errorUnexpected],
  ['아는 code', problem('not_implemented', 501), ko.errorNotImplemented],
  ['모르는 code, 400', problem('unknown.x', 400), ko.errorClient],
  ['모르는 code, 499', problem('unknown.x', 499), ko.errorClient],
  ['모르는 code, 500', problem('unknown.x', 500), ko.errorServer],
  ['모르는 code, 503', problem('unknown.x', 503), ko.errorServer],
  ['대역 밖 status 0', problem('unknown.x', 0), ko.errorUnexpected],
  ['대역 밖 status 302', problem('unknown.x', 302), ko.errorUnexpected],
])('%s', (_, error, expected) => {
  expect(errorMessage(ko, error)).toBe(expected);
});

test('다른 언어도 같은 규칙입니다', () => {
  expect(errorMessage(en, problem('not_implemented', 501))).toBe(en.errorNotImplemented);
});
