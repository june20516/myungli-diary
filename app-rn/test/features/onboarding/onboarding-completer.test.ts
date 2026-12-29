import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { FULL_DRAFT } from '../../support/onboarding';
import { signedInTokens } from '../../support/signed-in-tokens';

import type { AppError } from '@/core/api/app-error';
import { OfflineError, ProblemError } from '@/core/api/app-error';
import {
  createOnboardingCompleter,
  isInputProblem,
  OnboardingInputRejected,
} from '@/features/onboarding/application/onboarding-completer';
import { EMPTY_DRAFT, type OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';

const problem = (code: string, status = 422) =>
  new ProblemError({ code, status, fieldErrors: [], traceId: '' });

function setUp(draft: OnboardingDraft = FULL_DRAFT, hasProfile = false) {
  const reporter = new FakeCrashReporter();
  const tokens = signedInTokens();
  const createProfile = jest.fn().mockResolvedValue({});
  const clear = jest.fn().mockResolvedValue(undefined);
  const refreshEntry = jest.fn<Promise<AppError | null>, []>().mockResolvedValue(null);
  const completer = createOnboardingCompleter({
    input: { load: () => Promise.resolve(draft), clear },
    account: () => ({ id: 'acc-1', hasProfile, createProfile }),
    locale: () => ({ language: 'ko', isKoreaRegion: true }),
    currentTimezone: () => 'Asia/Tokyo',
    ...{ refreshEntry, tokens, reporter },
  });
  return { completer, createProfile, clear, refreshEntry, tokens, reporter };
}

test('프로필을 만들고, 입력을 지우고, 진입을 다시 계산합니다', async () => {
  const { completer, createProfile, clear, refreshEntry } = setUp({
    ...FULL_DRAFT,
    honorific: ' 별님 ',
  });
  await completer.complete();
  expect(createProfile.mock.calls).toEqual([
    [
      {
        honorific: '별님',
        language: 'ko',
        currentTimezone: 'Asia/Tokyo',
        birth: {
          calendar: 'solar',
          date: { year: 1990, month: 5, day: 15 },
          isLeapMonth: false,
          time: { status: 'known', value: '14:30' },
          gender: 'female',
          timezone: 'Asia/Seoul',
          place: { status: 'not_asked' },
        },
        notification: { status: 'not_asked' },
      },
    ],
  ]);
  expect(clear.mock.invocationCallOrder[0]).toBeLessThan(
    refreshEntry.mock.invocationCallOrder[0] ?? 0,
  );
});

test('입력 오류면 입력을 남기고, 진입을 다시 계산하지 않습니다', async () => {
  const { completer, createProfile, clear, refreshEntry } = setUp();
  createProfile.mockRejectedValue(problem('birth.invalid'));
  await expect(completer.complete()).rejects.toBeInstanceOf(OnboardingInputRejected);
  expect(clear).not.toHaveBeenCalled();
  expect(refreshEntry).not.toHaveBeenCalled();
});

test('저장한 뒤 진입 계산만 실패했으면, 다시 부를 때 진입만 계산합니다', async () => {
  const { completer, createProfile, refreshEntry } = setUp();
  const offline = new OfflineError();
  refreshEntry.mockResolvedValueOnce(offline);
  await expect(completer.complete()).rejects.toBe(offline);
  await completer.complete();
  expect(createProfile).toHaveBeenCalledTimes(1);
  expect(refreshEntry).toHaveBeenCalledTimes(2);
});

test('입력을 지우지 못해도 이어 가고 보고합니다', async () => {
  const { completer, clear, refreshEntry, reporter } = setUp();
  clear.mockRejectedValue(new TypeError('지우지 못함'));
  await completer.complete();
  expect(refreshEntry).toHaveBeenCalledTimes(1);
  expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
});

test.each([
  ['프로필이 이미 있으면', FULL_DRAFT, true],
  ['입력을 다 받지 않았으면', { ...FULL_DRAFT, time: null }, false],
])('%s 저장하지 않습니다', async (_, draft, hasProfile) => {
  const { completer, createProfile } = setUp(draft, hasProfile);
  await expect(completer.complete()).rejects.toThrow();
  expect(createProfile).not.toHaveBeenCalled();
});

test('입력 오류는 birth, date, name, request.inconsistent의 422뿐입니다', () => {
  const inputCodes = ['birth.invalid', 'date.invalid', 'name.too_long', 'request.inconsistent'];
  expect(inputCodes.every((code) => isInputProblem(problem(code)))).toBe(true);
  expect(isInputProblem(problem('consent.required', 403))).toBe(false);
  expect(isInputProblem(problem('birth.invalid', 400))).toBe(false);
  expect(isInputProblem(new OfflineError())).toBe(false);
});

describe('로그인이나 약관 동의 직후(completeIfReady)', () => {
  test('다 받아 두었으면 저장합니다', async () => {
    expect(await setUp().completer.completeIfReady()).toBe(true);
  });

  test('덜 받았으면 저장하지 않습니다', async () => {
    const { completer, createProfile } = setUp(EMPTY_DRAFT);
    expect(await completer.completeIfReady()).toBe(false);
    expect(createProfile).not.toHaveBeenCalled();
  });

  test('거절되면 첫 단계가 보일 이유를 남기고, 로그아웃하면 지웁니다', async () => {
    const { completer, createProfile, tokens, reporter } = setUp();
    const reason = problem('name.emoji');
    createProfile.mockRejectedValue(reason);
    expect(await completer.completeIfReady()).toBe(false);
    expect(completer.rejection.getState()).toBe(reason);
    expect(reporter.errors).toEqual([]);
    await tokens.signOut();
    expect(completer.rejection.getState()).toBeNull();
  });

  test('다른 실패는 남기지 않고, 예상 밖 오류만 보고합니다', async () => {
    const { completer, createProfile, reporter } = setUp();
    createProfile.mockRejectedValueOnce(new OfflineError());
    expect(await completer.completeIfReady()).toBe(false);
    expect(reporter.errors).toEqual([]);
    createProfile.mockRejectedValueOnce(new TypeError('예상 밖'));
    expect(await completer.completeIfReady()).toBe(false);
    expect(reporter.errors).toEqual([{ errorType: 'TypeError' }]);
    expect(completer.rejection.getState()).toBeNull();
  });
});
