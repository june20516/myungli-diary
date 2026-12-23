import { QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { createFakeApi, scenarioOf } from '../../support/fixture-files';

import { OfflineError } from '@/core/api/app-error';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { createAppQueryClient } from '@/core/query/query-client';
import { diariesOnOptions } from '@/features/diary/application/diary-queries';
import { createDiaryRemoval, isDiaryGone } from '@/features/diary/application/diary-removal';
import { createDiaryRepository } from '@/features/diary/data/diary-repository';

const date = '2026-10-12' as CalendarDate;
const id = '7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001';

async function setUp() {
  const { api } = createFakeApi(scenarioOf('member'));
  const reporter = new FakeCrashReporter();
  const client = createAppQueryClient(reporter);
  const diaries = createDiaryRepository(api);
  const drafts = { remove: jest.fn(() => Promise.resolve()) };
  const remove = createDiaryRemoval({ diaries, drafts, client, reporter });
  const diary = await diaries.find(id);
  if (!diary) throw new Error('일기가 없습니다');
  return { diaries, reporter, client, drafts, remove, diary };
}

test('지우면 그 일기의 초안을 지우고, 보고 있는 그날 일기를 다시 받습니다', async () => {
  const { client, diaries, drafts, remove, diary, reporter } = await setUp();
  const day = new QueryObserver(client, diariesOnOptions(diaries, date, reporter));
  const close = day.subscribe(() => undefined);
  await day.refetch();
  expect(day.getCurrentResult().data).toHaveLength(1);

  await remove(diary);
  expect(drafts.remove).toHaveBeenCalledWith({ date, diaryId: id });
  await expect(diaries.find(id)).resolves.toBeNull();
  await day.refetch({ cancelRefetch: false });
  expect(day.getCurrentResult().data).toHaveLength(0);
  close();
});

test('이미 없는 일기면 초안은 지우고 그 오류를 던집니다', async () => {
  const { diaries, drafts, remove, diary } = await setUp();
  await diaries.delete(id);
  const error: unknown = await remove(diary).catch((thrown: unknown) => thrown);
  expect(isDiaryGone(error)).toBe(true);
  expect(drafts.remove).toHaveBeenCalledTimes(1);
});

test('다른 이유로 지우지 못하면 초안을 남깁니다', async () => {
  const { client, drafts, diary, reporter } = await setUp();
  const offline = new OfflineError();
  const remove = createDiaryRemoval({
    diaries: { delete: () => Promise.reject(offline) },
    ...{ drafts, client, reporter },
  });
  await expect(remove(diary)).rejects.toBe(offline);
  expect(drafts.remove).not.toHaveBeenCalled();
});

test('초안을 지우지 못해도 일기는 지운 것으로 끝나고, 보고합니다', async () => {
  const { drafts, remove, diary, reporter } = await setUp();
  drafts.remove.mockRejectedValue(new Error('disk'));
  await expect(remove(diary)).resolves.toBeUndefined();
  expect(reporter.errors).toHaveLength(1);
});
