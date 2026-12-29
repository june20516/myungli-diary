import { QueryObserver } from '@tanstack/react-query';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';
import { pathOfRequest } from '../../support/fake-server';
import { createFakeApi, scenarioOf } from '../../support/fixture-files';
import { openTestDatabase } from '../../support/node-database';

import { OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import { dataOf } from '@/core/api/client';
import type { FakeServer } from '@/core/api/fake/fake-server';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { createAppQueryClient } from '@/core/query/query-client';
import { createDiaryEditorOpener, DRAFT_DELAY_MS } from '@/features/diary/application/diary-editor';
import { diariesOnOptions } from '@/features/diary/application/diary-queries';
import { createDiaryDraftStore } from '@/features/diary/data/diary-draft-store';
import { createDiaryRepository } from '@/features/diary/data/diary-repository';
import type { DiaryEditTarget } from '@/features/diary/model/diary-edit-target';

type Daily = components['schemas']['Daily'];

const today = '2026-10-13' as CalendarDate;
const written = '2026-10-12' as CalendarDate;
const WRITTEN_ID = '7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001';
const newToday = { kind: 'new', date: today } as const;
const existing = { kind: 'existing', id: WRITTEN_ID } as const;
const todayDraft = { date: today, diaryId: null };

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

const draftDelay = () => jest.advanceTimersByTimeAsync(DRAFT_DELAY_MS);
const settle = () => jest.advanceTimersByTimeAsync(0);

/** 대역 server 앞의 일기 쓰기. `network.answer`가 응답을 주면 server에 보내지 않습니다. */
function setUp(scenario = 'member') {
  const network: {
    answer: (request: Request) => Promise<Response> | null;
    daily: (daily: Daily) => Daily | Promise<Daily>;
  } = { answer: () => null, daily: (daily) => daily };
  const creates: { body: Record<string, unknown>; key: string | null }[] = [];
  const intercept = async (request: Request, fake: FakeServer) => {
    if (request.method === 'POST' && pathOfRequest(request) === '/v1/diaries') {
      creates.push({
        body: (await request.clone().json()) as Record<string, unknown>,
        key: request.headers.get('Idempotency-Key'),
      });
    }
    return network.answer(request) ?? fake.send(request);
  };
  const { api, server } = createFakeApi(scenarioOf(scenario), undefined, undefined, intercept);
  const reporter = new FakeCrashReporter();
  const client = createAppQueryClient(reporter);
  const diaries = createDiaryRepository(api);
  const drafts = createDiaryDraftStore(openTestDatabase(), 'account');
  const fetchDaily = jest.fn(async (date: CalendarDate) =>
    network.daily(await dataOf(api.GET('/v1/daily/{date}', { params: { path: { date } } }))),
  );
  const tryOpen = createDiaryEditorOpener({ diaries, drafts, client, fetchDaily, reporter });
  return {
    ...{ network, creates, server, reporter, client, diaries, drafts, fetchDaily },
    open: async (target: DiaryEditTarget = newToday) => {
      const editor = await tryOpen(target);
      if (!editor) throw new Error('일기가 없습니다');
      return editor;
    },
    tryOpen,
    /** 다음 만들기 하나의 응답을 잃습니다. */
    loseNextCreate: () => {
      network.answer = (request) => {
        if (request.method !== 'POST') return null;
        network.answer = () => null;
        return Promise.reject(new TimeoutError());
      };
    },
    /** 만들기를 붙잡습니다. 돌려준 함수를 부르면 server에 보냅니다. */
    holdCreate: () => {
      const hold = Promise.withResolvers<undefined>();
      network.answer = (request) =>
        request.method === 'POST' ? hold.promise.then(() => server.send(request)) : null;
      return () => {
        hold.resolve(undefined);
      };
    },
  };
}

type Editor = Awaited<ReturnType<ReturnType<typeof setUp>['open']>>;
const stateOf = (editor: Editor) => editor.store.getState();
const saveText = (editor: Editor, body: string) => {
  editor.write(body);
  return editor.save();
};

describe('새 일기를 열 때', () => {
  test('빈 글이고, 그날의 질문 후보와 일진이 있습니다', async () => {
    const editor = await setUp().open();
    expect(stateOf(editor)).toMatchObject({
      ...{ body: '', diary: null, savedTo: null, isOffline: false },
      guide: { index: 0, isDetached: false },
    });
    expect(stateOf(editor).guide?.candidates).toHaveLength(4);
    expect(stateOf(editor).dayPillar).toMatchObject({ stem: 'gyeong', branch: 'shin' });
  });

  test('초안이 있으면 그 글과 질문으로 시작합니다(A48, A115)', async () => {
    const app = setUp();
    const guide = { messageKey: 'guide.harmony', variant: '2' };
    await app.drafts.write(todayDraft, { body: '이어 쓸 글', guide });
    expect(stateOf(await app.open())).toMatchObject({
      ...{ body: '이어 쓸 글', savedTo: 'local' },
      guide: { index: 1 },
    });
  });

  test('연결하지 못해도 초안으로 쓸 수 있고, 연결되면 질문 없이 보냅니다', async () => {
    const app = setUp();
    await app.drafts.write(todayDraft, { body: '초안', guide: null });
    app.fetchDaily.mockRejectedValueOnce(new OfflineError());
    const editor = await app.open();
    expect(stateOf(editor)).toMatchObject({ body: '초안', isOffline: true, dayPillar: null });
    expect(app.reporter.errors).toHaveLength(0);
    await editor.save();
    expect(app.creates[0]?.body).not.toHaveProperty('guideQuestion');
  });

  test('질문을 뗀 초안은 후보를 받지 못해도 뗀 대로 보냅니다', async () => {
    const app = setUp();
    await app.drafts.write(todayDraft, { body: '뗀 채 쓴 글', guide: 'detached' });
    app.fetchDaily.mockRejectedValueOnce(new OfflineError());
    await (await app.open()).save();
    expect(app.creates[0]?.body).toMatchObject({ withoutGuideQuestion: true });
  });

  test('예상 밖의 오류로 받지 못하면 보고하고 엽니다', async () => {
    const app = setUp();
    app.fetchDaily.mockRejectedValueOnce(new Error('모양이 다릅니다'));
    expect(stateOf(await app.open())).toMatchObject({ isOffline: false, dayPillar: null });
    expect(app.reporter.errors).toHaveLength(1);
  });
});

describe('쓴 일기를 열 때', () => {
  test('그 일기의 글이고 질문을 바꿀 수 없습니다. 일진은 기다리지 않습니다', async () => {
    const app = setUp();
    const hold = Promise.withResolvers<undefined>();
    app.network.daily = (daily) => hold.promise.then(() => daily);
    const editor = await app.open(existing);
    expect(editor.date).toBe(written);
    expect(stateOf(editor)).toMatchObject({
      ...{ savedTo: 'saved', guide: null, dayPillar: 'loading' },
      body: expect.stringMatching(/^오랜만에/) as string,
    });
    hold.resolve(undefined);
    await settle();
    expect(stateOf(editor).dayPillar).toHaveProperty('stem');
  });

  test('일진을 받지 못하면 일진만 없습니다', async () => {
    const app = setUp();
    app.fetchDaily.mockRejectedValueOnce(new OfflineError());
    const editor = await app.open(existing);
    await settle();
    expect(stateOf(editor)).toMatchObject({ dayPillar: null, isOffline: false });
  });

  test('그 일기의 초안이 저장된 글보다 앞섭니다', async () => {
    const app = setUp();
    const target = { date: written, diaryId: WRITTEN_ID };
    await app.drafts.write(target, { body: '고치던 글', guide: null });
    expect(stateOf(await app.open(existing))).toMatchObject({
      ...{ body: '고치던 글', savedTo: 'local' },
    });
  });

  test('없는 일기면 null입니다', async () => {
    await expect(setUp().tryOpen({ kind: 'existing', id: 'gone' })).resolves.toBeNull();
  });
});

describe('초안(A48)', () => {
  test('입력이 멈추면 씁니다. 글을 다 지우면 초안도 지웁니다', async () => {
    const { open, drafts } = setUp();
    const editor = await open();
    editor.write('쓰는');
    await jest.advanceTimersByTimeAsync(DRAFT_DELAY_MS - 1);
    editor.write('쓰는 중');
    await jest.advanceTimersByTimeAsync(DRAFT_DELAY_MS - 1);
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
    expect(stateOf(editor).savedTo).toBeNull();
    await jest.advanceTimersByTimeAsync(1);
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: '쓰는 중' });
    expect(stateOf(editor).savedTo).toBe('local');

    editor.write(' \n');
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
  });

  test('질문을 바꾸거나 떼거나 다시 붙인 것도 글과 함께 남습니다', async () => {
    const { open, drafts } = setUp();
    const editor = await open();
    editor.write('쓰는 중');
    editor.swapQuestion();
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toEqual({
      ...{ body: '쓰는 중', guide: { messageKey: 'guide.harmony', variant: '2' } },
    });
    editor.detachQuestion();
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ guide: 'detached' });
    editor.attachQuestion();
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({
      guide: { messageKey: 'guide.harmony', variant: '1' },
    });
  });

  test('쓴 글 없이 질문만 바꾸면 초안을 남기지 않습니다', async () => {
    const { open, drafts } = setUp();
    (await open()).swapQuestion();
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
  });

  test('화면을 떠나면 기다리지 않고 씁니다', async () => {
    const { open, drafts } = setUp();
    const editor = await open();
    editor.write('떠나기 직전의 글');
    editor.leave();
    await settle();
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: '떠나기 직전의 글' });
  });

  test('쓰지 못하면 보고하고, 쓰기는 이어 갑니다', async () => {
    const { open, drafts, reporter } = setUp();
    const editor = await open();
    jest.spyOn(drafts, 'write').mockRejectedValueOnce(new Error('disk'));
    editor.write('글');
    await draftDelay();
    expect(reporter.errors).toHaveLength(1);
    await expect(editor.save()).resolves.toMatchObject({ body: '글' });
  });
});

describe('저장', () => {
  test('고른 질문과 함께 만들고, 초안을 지우고, 겹친 저장은 하나만 보냅니다', async () => {
    const { open, drafts, creates } = setUp();
    const editor = await open();
    editor.write('들은 말');
    await draftDelay();
    editor.swapQuestion();
    const [saved, ignored] = await Promise.all([editor.save(), editor.save()]);
    expect(ignored).toBeNull();
    expect(saved).toMatchObject({ body: '들은 말', date: today });
    expect(creates).toHaveLength(1);
    expect(creates[0]?.body).toMatchObject({
      withoutGuideQuestion: false,
      guideQuestion: { messageKey: 'guide.harmony', variant: '2' },
    });
    expect(stateOf(editor)).toMatchObject({ savedTo: 'saved', diary: saved });
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
  });

  test('쓴 글이 없으면 보내지 않습니다', async () => {
    const { open, creates } = setUp();
    await expect(saveText(await open(), '  \n')).resolves.toBeNull();
    expect(creates).toHaveLength(0);
  });

  test('만든 뒤 다시 저장하면 그 일기를 고칩니다', async () => {
    const { open, creates, server } = setUp();
    const editor = await open();
    const created = await saveText(editor, '처음');
    await expect(saveText(editor, '고침')).resolves.toMatchObject({
      ...{ id: created?.id, body: '고침' },
    });
    expect(creates).toHaveLength(1);
    expect(server.requestsOf('updateDiary')).toHaveLength(1);
  });

  test('고치면 그 일기의 초안만 지웁니다', async () => {
    const { open, drafts, creates } = setUp();
    const own = { date: written, diaryId: WRITTEN_ID };
    const sameDay = { date: written, diaryId: null };
    await drafts.write(own, { body: '고치던 글', guide: null });
    await drafts.write(sameDay, { body: '같은 날 새 글', guide: null });
    await expect((await open(existing)).save()).resolves.toMatchObject({ id: WRITTEN_ID });
    expect(creates).toHaveLength(0);
    await expect(drafts.read(own)).resolves.toBeNull();
    await expect(drafts.read(sameDay)).resolves.toMatchObject({ body: '같은 날 새 글' });
  });

  test('보고 있는 그날의 일기를 다시 받습니다', async () => {
    const { open, client, diaries, reporter } = setUp();
    const day = new QueryObserver(client, diariesOnOptions(diaries, today, reporter));
    const close = day.subscribe(() => undefined);
    await saveText(await open(), '글');
    await settle();
    expect(day.getCurrentResult().data?.map(({ excerpt }) => excerpt)).toContain('글');
    close();
  });

  test.each([
    ['그대로 다시 저장하면 같은 키', () => undefined, true],
    [
      '글을 바꾸면 새 키',
      (editor: Editor) => {
        editor.write('다른 글');
      },
      false,
    ],
    [
      '질문을 바꾸면 새 키',
      (editor: Editor) => {
        editor.swapQuestion();
      },
      false,
    ],
    [
      '질문을 떼면 새 키',
      (editor: Editor) => {
        editor.detachQuestion();
      },
      false,
    ],
  ])('응답을 잃은 뒤 %s로 보냅니다', async (_name, change, isSameKey) => {
    const app = setUp();
    const editor = await app.open();
    app.loseNextCreate();
    await expect(saveText(editor, '같은 글')).rejects.toBeInstanceOf(TimeoutError);
    change(editor);
    await editor.save();
    const [first, second] = app.creates;
    expect(first?.key).toBeTruthy();
    expect(second?.key === first?.key).toBe(isSameKey);
  });
});

describe('저장하지 못했을 때', () => {
  test('연결하지 못하면 초안을 남기고 알립니다(A49)', async () => {
    const { open, network, drafts } = setUp();
    const editor = await open();
    network.answer = () => Promise.reject(new OfflineError());
    await expect(saveText(editor, '끊긴 글')).rejects.toBeInstanceOf(OfflineError);
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: '끊긴 글' });
    expect(stateOf(editor)).toMatchObject({ savedTo: 'local', isOffline: true });

    network.answer = () => null;
    await editor.save();
    expect(stateOf(editor)).toMatchObject({ savedTo: 'saved', isOffline: false });
  });

  test('그날 열 편을 다 썼으면 초안을 남깁니다', async () => {
    const { open, drafts } = setUp('diary-day-full');
    const editor = await open();
    await expect(saveText(editor, '열한째')).rejects.toMatchObject({ code: 'diary.day_full' });
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: '열한째' });
    expect(stateOf(editor)).toMatchObject({ savedTo: 'local', isOffline: false });
  });

  describe('고른 질문이 그날의 후보에 없으면(A115)', () => {
    async function openWithGoneQuestion() {
      const app = setUp();
      app.network.daily = (daily) => ({
        ...daily,
        guideCandidates: daily.guideCandidates
          .slice(0, 3)
          .map((slot, index) => (index === 2 ? { ...slot, messageKey: 'guide.gone' } : slot)),
      });
      const editor = await app.open();
      editor.swapQuestion();
      editor.swapQuestion();
      return { ...app, editor };
    }
    const invalid = { code: 'diary.guide_invalid' };

    test('후보를 다시 받아 첫 질문으로 돌아가고, 다시 저장할 수 있습니다', async () => {
      const { editor, network, fetchDaily, drafts } = await openWithGoneQuestion();
      network.daily = (daily) => daily;
      await expect(saveText(editor, '지킬 글')).rejects.toMatchObject(invalid);
      expect(fetchDaily).toHaveBeenCalledTimes(2);
      expect(stateOf(editor).guide).toMatchObject({ index: 0 });
      expect(stateOf(editor).guide?.candidates).toHaveLength(4);
      await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: '지킬 글' });
      await expect(editor.save()).resolves.toMatchObject({ body: '지킬 글' });
    });

    test('다시 받지 못하면 고른 질문을 지킵니다', async () => {
      const { editor, fetchDaily, drafts } = await openWithGoneQuestion();
      fetchDaily.mockRejectedValueOnce(new OfflineError());
      await expect(saveText(editor, '지킬 글')).rejects.toBeInstanceOf(ProblemError);
      expect(stateOf(editor).guide).toMatchObject({ index: 2 });
      await expect(drafts.read(todayDraft)).resolves.toMatchObject({
        guide: { messageKey: 'guide.gone' },
      });
    });
  });
});

describe('저장하는 동안 더 쓴 글', () => {
  const more = '저장 중에 더 쓴 글';

  test('저장한 뒤 그 일기의 초안이 됩니다', async () => {
    const { open, drafts, holdCreate } = setUp();
    const release = holdCreate();
    const editor = await open();
    const saving = saveText(editor, '저장한 글');
    editor.write(more);
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
    release();
    const saved = await saving;
    expect(saved).toMatchObject({ body: '저장한 글' });
    const target = { date: today, diaryId: saved?.id ?? '' };
    await expect(drafts.read(target)).resolves.toEqual({ body: more, guide: null });
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
    expect(stateOf(editor).savedTo).toBe('local');
  });

  test('화면을 떠나도 저장이 끝나면 그 일기의 초안이 됩니다', async () => {
    const { open, drafts, holdCreate } = setUp();
    const release = holdCreate();
    const editor = await open();
    const saving = saveText(editor, '저장한 글');
    editor.write(more);
    editor.leave();
    await settle();
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
    release();
    const saved = await saving;
    const target = { date: today, diaryId: saved?.id ?? '' };
    await expect(drafts.read(target)).resolves.toMatchObject({ body: more });
    await expect(drafts.read(todayDraft)).resolves.toBeNull();
  });

  test('저장하지 못해도 초안에 있습니다', async () => {
    const { open, drafts, network } = setUp();
    const editor = await open();
    const lost = Promise.withResolvers<Response>();
    network.answer = () => lost.promise;
    const saving = saveText(editor, '첫 글');
    editor.write(more);
    lost.reject(new OfflineError());
    await expect(saving).rejects.toBeInstanceOf(OfflineError);
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: more });
  });

  test('끝에서 초안을 쓰는 사이 들어온 글도 잠시 뒤 씁니다', async () => {
    const { open, drafts, network } = setUp();
    const editor = await open();
    network.answer = () => Promise.reject(new OfflineError());
    const write = drafts.write.bind(drafts);
    const disk = Promise.withResolvers<undefined>();
    jest.spyOn(drafts, 'write').mockImplementationOnce(async (...draft) => {
      await disk.promise;
      await write(...draft);
    });
    const failure = expect(saveText(editor, '첫 글')).rejects.toBeInstanceOf(OfflineError);
    await settle();
    editor.write(more);
    await draftDelay();
    disk.resolve(undefined);
    await failure;
    await draftDelay();
    await expect(drafts.read(todayDraft)).resolves.toMatchObject({ body: more });
  });
});
