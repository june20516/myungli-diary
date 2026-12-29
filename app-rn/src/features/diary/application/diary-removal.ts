import type { QueryClient } from '@tanstack/react-query';

import type { DiaryDraftStore } from '../data/diary-draft-store';
import type { DiaryRepository } from '../data/diary-repository';

import { refetchChangedDiary } from './diary-queries';

import { ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';

type Diary = components['schemas']['Diary'];

/** 이미 지워 없는 일기인지. */
export const isDiaryGone = (error: unknown): boolean =>
  error instanceof ProblemError && error.code === 'diary.not_found';

/**
 * 일기를 지우는 함수를 만듭니다(A50). 되살리기는 없습니다. 이미 없던 일기여도 초안을 지우고 화면들을 다시 받게 한
 * 뒤 그 오류를 던집니다.
 */
export function createDiaryRemoval(options: {
  diaries: Pick<DiaryRepository, 'delete'>;
  drafts: Pick<DiaryDraftStore, 'remove'>;
  client: QueryClient;
  reporter: CrashReporter;
}) {
  const { diaries, drafts, client, reporter } = options;

  async function forget({ id, date: written }: Diary): Promise<void> {
    const date = written as CalendarDate;
    try {
      await drafts.remove({ date, diaryId: id });
    } catch (error) {
      reportError(reporter, error);
    }
    void refetchChangedDiary(client, { id, date, isCountChanged: true });
  }

  return async (diary: Diary): Promise<void> => {
    try {
      await diaries.delete(diary.id);
    } catch (error) {
      if (isDiaryGone(error)) await forget(diary);
      throw error;
    }
    await forget(diary);
  };
}
