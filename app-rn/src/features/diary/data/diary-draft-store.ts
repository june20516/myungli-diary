import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { Database } from '@/core/storage/app-database';

type GuideChoice = components['schemas']['GuideChoice'];

/** 초안이 붙는 일기. 날짜의 새 일기(날짜마다 하나)이거나, 이미 있는 일기 한 편입니다. */
export interface DiaryDraftTarget {
  readonly date: CalendarDate;
  /** 고치는 일기의 id. 새 일기면 null입니다. */
  readonly diaryId: string | null;
}

export interface DiaryDraft {
  readonly body: string;
  /** 고른 오늘의 질문(A115). `detached`면 질문을 뗀 초안입니다(D116). 고르지 않았으면 null입니다. */
  readonly guide: GuideChoice | 'detached' | null;
}

interface DraftRow {
  body: string;
  guide_message_key: string | null;
  guide_variant: string | null;
  guide_detached: number;
}

export type DiaryDraftStore = ReturnType<typeof createDiaryDraftStore>;

/** 한 계정의 일기 초안. 로그아웃 정리가 지웁니다. */
export function createDiaryDraftStore(database: Database, accountId: string) {
  const keyOf = ({ date, diaryId }: DiaryDraftTarget) => [accountId, date, diaryId ?? ''];
  return {
    async read(target: DiaryDraftTarget): Promise<DiaryDraft | null> {
      const row = await database.getFirstAsync<DraftRow>(
        `SELECT body, guide_message_key, guide_variant, guide_detached FROM diary_drafts
         WHERE account_id = ? AND date = ? AND diary_id = ?`,
        ...keyOf(target),
      );
      return row && { body: row.body, guide: guideOf(row) };
    },

    /** 있으면 바꿉니다. */
    async write(target: DiaryDraftTarget, { body, guide }: DiaryDraft): Promise<void> {
      const choice = guide === 'detached' ? null : guide;
      await database.runAsync(
        `INSERT OR REPLACE INTO diary_drafts
           (account_id, date, diary_id, body, guide_message_key, guide_variant, guide_detached, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        ...keyOf(target),
        body,
        choice?.messageKey ?? null,
        choice?.variant ?? null,
        guide === 'detached' ? 1 : 0,
        Math.floor(Date.now() / 1000),
      );
    },

    async remove(target: DiaryDraftTarget): Promise<void> {
      await database.runAsync(
        'DELETE FROM diary_drafts WHERE account_id = ? AND date = ? AND diary_id = ?',
        ...keyOf(target),
      );
    },
  };
}

function guideOf(row: DraftRow): DiaryDraft['guide'] {
  if (row.guide_detached === 1) return 'detached';
  const { guide_message_key: messageKey, guide_variant: variant } = row;
  return messageKey !== null && variant !== null ? { messageKey, variant } : null;
}
