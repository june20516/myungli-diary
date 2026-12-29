import type { QueryClient } from '@tanstack/react-query';
import { createStore } from 'zustand/vanilla';

import type { DiaryDraftStore, DiaryDraftTarget } from '../data/diary-draft-store';
import type { DiaryRepository } from '../data/diary-repository';
import type { DiaryEditTarget } from '../model/diary-edit-target';
import {
  attachGuide,
  detachGuide,
  type DiaryGuide,
  guideDraftOf,
  guideInputOf,
  openGuide,
  swapGuide,
} from '../model/diary-guide';

import { refetchChangedDiary } from './diary-queries';

import { ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { createIdempotencyKeys } from '@/core/api/idempotency-keys';
import type { CalendarDate } from '@/core/clock/calendar-date';
import {
  type CrashReporter,
  reportError,
  reportUnlessAppError,
} from '@/core/platform/crash-reporter';
import { isConnectivityError } from '@/core/storage/cache-first';

type Schemas = components['schemas'];
type Daily = Schemas['Daily'];
type Diary = Schemas['Diary'];

/** 입력이 멈춘 뒤 초안을 쓰기까지 기다리는 시간(A48). */
export const DRAFT_DELAY_MS = 800;

export interface DiaryEditState {
  readonly body: string;
  /** 저장된 일기. 아직 저장하지 않은 새 일기면 null입니다. */
  readonly diary: Diary | null;
  /** 새 일기의 오늘의 질문. 쓴 일기를 고치면 null이고, 질문을 바꿀 수 없습니다. */
  readonly guide: DiaryGuide | null;
  /** 그날의 일진. 받지 못했으면 null입니다. */
  readonly dayPillar: Schemas['Pillar'] | 'loading' | null;
  /** 글이 있는 곳. `saving`이면 server에 보내는 중이고, 아직 아무 데도 없으면 null입니다. */
  readonly savedTo: 'local' | 'saving' | 'saved' | null;
  /** 마지막으로 받거나 저장할 때 연결하지 못했는지(A49). */
  readonly isOffline: boolean;
}

export type DiaryEditor = ReturnType<typeof createDiaryEditor>;

interface EditorOptions {
  diaries: DiaryRepository;
  drafts: DiaryDraftStore;
  client: QueryClient;
  /** 그날의 응답을 server에서 받습니다. */
  fetchDaily: (date: CalendarDate) => Promise<Daily>;
  reporter: CrashReporter;
}

/**
 * 일기 쓰기를 여는 함수를 만듭니다. 기기에 남은 초안이 있으면 그 글과 질문으로 시작합니다(A48).
 *
 * - 새 일기는 그날의 응답을 받지 못해도 질문 없이 쓸 수 있습니다.
 * - 쓴 일기는 일진을 기다리지 않고 엽니다. 없는 일기면 null입니다.
 */
export function createDiaryEditorOpener(options: EditorOptions) {
  const { diaries, drafts, reporter } = options;

  async function dailyOf(date: CalendarDate): Promise<{ daily?: Daily; isOffline: boolean }> {
    try {
      return { daily: await options.fetchDaily(date), isOffline: false };
    } catch (error) {
      reportUnlessAppError(reporter, error);
      return { isOffline: isConnectivityError(error) };
    }
  }

  async function openNew(date: CalendarDate): Promise<DiaryEditor> {
    const [draft, { daily, isOffline }] = await Promise.all([
      drafts.read({ date, diaryId: null }),
      dailyOf(date),
    ]);
    return createDiaryEditor(options, date, {
      body: draft?.body ?? '',
      diary: null,
      guide: openGuide(daily?.guideCandidates ?? [], draft?.guide ?? null),
      dayPillar: daily?.dayPillar ?? null,
      savedTo: draft && 'local',
      isOffline,
    });
  }

  async function openWritten(id: string): Promise<DiaryEditor | null> {
    const diary = await diaries.find(id);
    if (!diary) return null;
    const date = diary.date as CalendarDate;
    const draft = await drafts.read({ date, diaryId: id });
    const editor = createDiaryEditor(options, date, {
      body: draft?.body ?? diary.body,
      diary,
      guide: null,
      dayPillar: 'loading',
      savedTo: draft ? 'local' : 'saved',
      isOffline: false,
    });
    void dailyOf(date).then(({ daily }) => {
      editor.store.setState({ dayPillar: daily?.dayPillar ?? null });
    });
    return editor;
  }

  return (target: DiaryEditTarget): Promise<DiaryEditor | null> =>
    target.kind === 'new' ? openNew(target.date) : openWritten(target.id);
}

/**
 * 일기 한 편을 쓰는 동안의 상태와 동작.
 *
 * 입력이 멈추면 초안을 쓰고, 저장하지 못해도 초안은 남습니다(A49). 저장하는 동안 들어온 글은 저장이 끝난 뒤 그 일기의
 * 초안이 됩니다. 화면을 닫을 때 `leave`를 부릅니다.
 */
function createDiaryEditor(
  { diaries, drafts, client, fetchDaily, reporter }: EditorOptions,
  date: CalendarDate,
  opened: DiaryEditState,
) {
  const store = createStore<DiaryEditState>(() => opened);
  const idempotency = createIdempotencyKeys();
  /** 초안에 쓰지 않은 글이나 질문이 있는지. */
  let hasUnwritten = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const isSaving = () => store.getState().savedTo === 'saving';

  const draftTarget = (): DiaryDraftTarget => ({
    date,
    diaryId: store.getState().diary?.id ?? null,
  });

  /** 초안을 쓰거나 지우지 못해도 쓰기는 이어 갑니다. */
  async function orReport(action: () => Promise<void>): Promise<void> {
    try {
      await action();
    } catch (error) {
      reportError(reporter, error);
    }
  }

  function writeDraft(): Promise<void> {
    hasUnwritten = false;
    const { body, diary, guide } = store.getState();
    const target = draftTarget();
    if (isBlank(body)) return orReport(() => drafts.remove(target));
    const draftGuide = guide && !diary ? guideDraftOf(guide) : null;
    return orReport(() => drafts.write(target, { body, guide: draftGuide }));
  }

  async function flush(): Promise<void> {
    if (!hasUnwritten || isSaving()) return;
    await writeDraft();
    if (!isSaving() && !isBlank(store.getState().body)) store.setState({ savedTo: 'local' });
  }

  function writeDraftSoon(): void {
    hasUnwritten = true;
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), DRAFT_DELAY_MS);
  }

  /** 저장을 끝냅니다. 그 사이 들어온 글은 다시 초안으로 씁니다. */
  function finish(result: Partial<DiaryEditState>): void {
    store.setState(result);
    if (hasUnwritten) writeDraftSoon();
  }

  async function send(body: string): Promise<Diary> {
    const { diary, guide } = store.getState();
    if (diary) return diaries.update(diary.id, body);
    const input = { date, body, ...(guide && guideInputOf(guide)) };
    const created = await diaries.create(input, idempotency.keyOf(input));
    idempotency.forget();
    return created;
  }

  /** 그날의 후보를 다시 받습니다. 받지 못하면 받아 둔 후보와 고른 질문을 그대로 둡니다. */
  async function refreshGuide(): Promise<void> {
    const { guide } = store.getState();
    if (!guide) return;
    try {
      const { guideCandidates } = await fetchDaily(date);
      store.setState({ guide: openGuide(guideCandidates, guideDraftOf(guide)) });
    } catch (error) {
      reportUnlessAppError(reporter, error);
    }
  }

  function changeGuide(change: (guide: DiaryGuide) => DiaryGuide): void {
    const { body, diary, guide } = store.getState();
    if (!guide || diary || isSaving()) return;
    store.setState({ guide: change(guide) });
    if (!isBlank(body)) writeDraftSoon();
  }

  return {
    date,
    store,

    write: (body: string): void => {
      store.setState({ body });
      writeDraftSoon();
    },

    swapQuestion: () => {
      changeGuide(swapGuide);
    },
    detachQuestion: () => {
      changeGuide(detachGuide);
    },
    attachQuestion: () => {
      changeGuide(attachGuide);
    },

    /** 저장한 일기를 돌려줍니다. 저장하는 중이거나 쓴 글이 없으면 null입니다. */
    async save(): Promise<Diary | null> {
      const { body, diary } = store.getState();
      if (isSaving() || isBlank(body)) return null;
      clearTimeout(timer);
      hasUnwritten = false;
      store.setState({ savedTo: 'saving' });
      let saved: Diary;
      try {
        saved = await send(body);
      } catch (error) {
        // 고른 질문이 그날의 후보에 없습니다(A115).
        if (isGuideInvalid(error)) await refreshGuide();
        await writeDraft();
        finish({ savedTo: 'local', isOffline: isConnectivityError(error) });
        throw error;
      }
      const written = draftTarget();
      await orReport(() => drafts.remove(written));
      store.setState({ diary: saved });
      const hasMore = store.getState().body !== body;
      if (hasMore) await writeDraft();
      finish({
        savedTo: hasMore && !isBlank(store.getState().body) ? 'local' : 'saved',
        isOffline: false,
      });
      void refetchChangedDiary(client, { id: saved.id, date, isCountChanged: diary === null });
      return saved;
    },

    /** 화면을 닫습니다. 아직 쓰지 않은 초안을 바로 씁니다. 저장하는 중이면 저장이 끝에서 씁니다. */
    leave(): void {
      clearTimeout(timer);
      void flush();
    },
  };
}

export const isBlank = (body: string): boolean => body.trim() === '';

const isGuideInvalid = (error: unknown): boolean =>
  error instanceof ProblemError && error.code === 'diary.guide_invalid';
