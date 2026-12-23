import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import { createProfileEditor } from '@/features/profile/application/profile-editor';
import type { BirthOnScreen } from '@/features/profile/model/birth-edits';

const saved: BirthOnScreen = {
  birth: {
    calendar: 'solar',
    date: { year: 1990, month: 5, day: 15 },
    isLeapMonth: false,
    time: { status: 'unknown' },
    gender: 'female',
    timezone: 'Asia/Seoul',
    place: { status: 'not_asked' },
  },
};

function setUp(failure: Error) {
  const reporter = new FakeCrashReporter();
  const fail = () => Promise.reject(failure);
  return { reporter, editor: createProfileEditor({ update: fail, changeBirth: fail }, reporter) };
}

test('저장하다 난 예상 밖 오류는 보고하고 일반 오류로 알립니다(D64)', async () => {
  const { reporter, editor } = setUp(new Error('플랫폼 오류'));
  await expect(editor.saveHonorific('별')).rejects.toBeInstanceOf(UnexpectedError);
  expect(await editor.saveBirth(saved)).toBe(false);
  expect(editor.store.getState().error).toBeInstanceOf(UnexpectedError);
  expect(reporter.errors).toHaveLength(2);
});

test('연결 오류처럼 아는 오류는 보고하지 않습니다', async () => {
  const { reporter, editor } = setUp(new OfflineError());
  await expect(editor.saveHonorific('별')).rejects.toBeInstanceOf(OfflineError);
  expect(await editor.saveBirth(saved)).toBe(false);
  expect(editor.store.getState().error).toBeInstanceOf(OfflineError);
  expect(reporter.errors).toEqual([]);
});
