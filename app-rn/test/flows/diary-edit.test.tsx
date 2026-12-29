import { router } from 'expo-router';
import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { dailyFixture } from '../support/account-data';
import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { measureBoxes } from '../support/measure-layout';
import { endFlowTest, goTo, openPath, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { CalendarDate } from '@/core/clock/calendar-date';
import { datedPathOf, diaryPathOf } from '@/core/ia/dated-path';
import { messagesByLanguage } from '@/core/l10n/messages';
import { motion } from '@/design/tokens/gen/tokens';
import { DRAFT_DELAY_MS } from '@/features/diary/application/diary-editor';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const WRITTEN = '7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001';
const NEW_TODAY = datedPathOf('diary-edit', '2026-10-13' as CalendarDate);
const questions = [
  '오늘 마음이 잘 맞았던 대화가 있었다면 적어 볼까요?',
  '오늘 함께해서 좋았던 사람이 있었나요?',
  '오늘 끝까지 지키고 싶었던 내 생각을 적어 볼까요?',
  '오늘 함께 시간을 보낸 사람이 있었다면 그 이야기를 적어 볼까요?',
] as const;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  // 도장 자리까지 스크롤하려면 자리를 재야 합니다.
  measureBoxes({ width: 40 });
});
afterEach(endFlowTest);

/** 오늘 화면 위에 일기 쓰기를 쌓아 엽니다. */
async function openEdit(path: string = NEW_TODAY, answer?: Answer, scenario = 'member') {
  const app = await openWithNetwork(scenario, answer);
  await openPath(path);
  return app;
}
const edit = () => within(screen.getByTestId('diary-edit'));
const body = () => screen.getByTestId('diary-edit.body.placeholder');
const write = (text: string) => fireEvent.changeText(body(), text);
const saveButton = () => screen.getByTestId('diary-edit.save.cta');
const save = () => press('diary-edit.save.cta');
/** 도장과 대표 태그가 나타나고 다음 화면으로 넘어갈 때까지. */
const saveAndWait = async () => {
  await save();
  await settleApp();
};
/** 머리 가운데의 제목 글자. 초안 상태가 보이면 없습니다. */
const titleText = () => edit().queryByText(ko.diaryEditBarTitle, { includeHiddenElements: true });
const status = () => screen.queryByTestId('diary-edit.draft.status');
const question = (text: string) => screen.queryByLabelText(text);
const swapButton = () => screen.queryByRole('button', { name: ko.diaryEditQuestionSwap });
const swap = async () => {
  const button = swapButton();
  if (button) await fireEvent.press(button);
  await settleApp();
};
const isCreate = (request: Request) =>
  request.method === 'POST' && pathOfRequest(request) === '/v1/diaries';

describe('새 일기', () => {
  test('날짜와 일진, 그날의 질문이 있고, 쓴 글이 없으면 저장할 수 없습니다', async () => {
    covers({ decisions: ['D22'] });
    await openEdit();
    expectAppBarTitle('diary-edit', ko.diaryEditBarTitle);
    expect(edit().getByLabelText('10월 화요일 13, 경신일')).toBeTruthy();
    expect(question(questions[0])).toBeTruthy();
    expect(body()).toHaveProp('placeholder', ko.diaryEditBodyPlaceholder);
    expect(saveButton()).toBeDisabled();
    await write('글');
    expect(saveButton()).toBeEnabled();
    await write('  ');
    expect(saveButton()).toBeDisabled();
  });

  test('이미 쓴 날에도 빈 글입니다', async () => {
    await openEdit(datedPathOf('diary-edit', '2026-10-12' as CalendarDate));
    expect(edit().getByLabelText(/^10월 월요일 12/)).toBeTruthy();
    await write('두 번째 글');
    expect(saveButton()).toBeEnabled();
  });

  test('질문은 네 후보를 돌고, 저장하면 고른 질문이 일기에 남습니다', async () => {
    covers({ exits: ['diary-edit>diary-view'] });
    const app = await openEdit();
    for (const next of [...questions.slice(1), questions[0], questions[1]]) {
      await swap();
      expect(question(next)).toBeTruthy();
    }
    await write('들은 말을 적었다.');
    await saveAndWait();
    expect(app.server.requestsOf('createDiary')).toHaveLength(1);
    expect(screen).toHavePathname('/diary-view');
    expect(screen.getByText(questions[1])).toBeTruthy();
    expect(swapButton()).toBeNull();
  });

  test('질문을 떼면 권유 줄이고, 다시 붙이면 첫 질문입니다. 뗀 채 저장하면 질문이 없습니다', async () => {
    const app = await openEdit();
    await swap();
    await press('diary-edit.guide.remove');
    expect(question(questions[1])).toBeNull();
    expect(swapButton()).toBeNull();
    await press('diary-edit.guide.attach');
    expect(question(questions[0])).toBeTruthy();
    await press('diary-edit.guide.remove');
    await write('질문 없이 적었다.');
    await saveAndWait();
    const [created] = app.server.requestsOf('createDiary');
    expect(created?.body).toMatchObject({ withoutGuideQuestion: true });
    expect(created?.body).not.toHaveProperty('guideQuestion');
    expect(screen).toHavePathname('/diary-view');
    expect(screen.getByText('질문 없이 적었다.')).toBeTruthy();
    expect(screen.queryByTestId('diary-quote-line')).toBeNull();
  });

  test('여는 동안에도 날짜가 있습니다', async () => {
    covers({ states: ['diary-edit:loading'] });
    await openEdit(NEW_TODAY, (request) =>
      isGet(request, '/v1/daily/2026-10-13') ? new Promise(() => undefined) : null,
    );
    expect(edit().getByTestId('screen-state.loading')).toBeTruthy();
    expect(edit().getByLabelText('10월 화요일 13', { includeHiddenElements: true })).toBeTruthy();
    expect(saveButton()).toBeDisabled();
  });
});

describe('초안(A48)', () => {
  test('쓰는 동안에만 머리에 초안 상태와 글자 수가 보입니다', async () => {
    await openEdit();
    expect(titleText()).toBeTruthy();
    await fireEvent(body(), 'focus');
    expect(status()).toBeNull();
    await write('열 글자 일기 쓰기');
    await advanceTime(DRAFT_DELAY_MS);
    expect(status()).toHaveProp('accessibilityLabel', ko.diaryEditDraftStatusLocal);
    expect(
      edit().getByText(ko.diaryEditLengthCount({ count: 10 }), { includeHiddenElements: true }),
    ).toBeTruthy();
    await settleApp();
    expect(titleText()).toBeNull();
    await fireEvent(body(), 'blur');
    await settleApp();
    expect(status()).toBeNull();
    expect(titleText()).toBeTruthy();
  });

  test('쓰다 나갔다가 다시 열면 그 글과 질문입니다', async () => {
    covers({ states: ['diary-edit:draft'] });
    await openEdit();
    await swap();
    await write('쓰다 만 글');
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/today');
    await openPath(NEW_TODAY);
    expect(body()).toHaveProp('value', '쓰다 만 글');
    expect(question(questions[1])).toBeTruthy();
  });
});

describe('저장', () => {
  test('도장과 대표 태그를 보인 뒤 알리고, 쓰기 화면을 그 일기로 바꿉니다', async () => {
    covers({ exits: ['diary-edit>diary-view'], decisions: ['D49'] });
    await openEdit();
    await write('회의에서 먼저 말을 꺼냈다.');
    await fireEvent.press(saveButton());
    await advanceTime(motion.medium + motion.stamp + 100);
    expect(
      within(edit().getByTestId('diary-seal-room')).queryAllByText('10.13', {
        includeHiddenElements: true,
      }),
    ).toHaveLength(1);
    expect(edit().getByTestId('diary-paper-tags')).toBeTruthy();
    expect(saveButton()).toBeDisabled();
    await settleApp();
    expect(screen.getByText(ko.diaryEditSavedTags)).toBeTruthy();
    expect(screen).toHavePathname('/diary-view');
    expect(screen.getByText('회의에서 먼저 말을 꺼냈다.')).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/today');
  });

  /** 만들기를 붙잡은 채 저장을 누릅니다. 돌려준 함수를 부르면 저장이 끝납니다. */
  async function holdSaving(app: Awaited<ReturnType<typeof openEdit>>) {
    const hold = Promise.withResolvers<undefined>();
    app.network.answer = (request, server) =>
      isCreate(request) ? hold.promise.then(() => server.send(request)) : null;
    await write('보내는 중인 글');
    await save();
    return async () => {
      await act(async () => {
        hold.resolve(undefined);
        await hold.promise;
      });
      await settleApp();
      await settleApp();
    };
  }

  test('저장하는 동안에는 뒤로 갈 수 없습니다', async () => {
    const finish = await holdSaving(await openEdit());
    expect(saveButton()).toBeBusy();
    await back.press();
    await settleApp();
    await fireEvent.press(edit().getByRole('button', { name: ko.appBarBack }));
    await settleApp();
    expect(screen).toHavePathname('/diary-edit');
    await finish();
    expect(screen).toHavePathname('/diary-view');
  });

  test('아래에 화면이 없으면 뒤로는 일기 목록으로 갑니다. 저장하는 동안에는 가지 않습니다', async () => {
    const app = await openWithNetwork();
    await act(() => {
      router.dismissAll();
      router.replace(NEW_TODAY);
    });
    await settleApp();
    const pressBack = async () => {
      await fireEvent.press(edit().getByRole('button', { name: ko.appBarBack }));
      await settleApp();
    };
    app.network.answer = (request) => (isCreate(request) ? new Promise(() => undefined) : null);
    await write('바닥에서 쓰는 글');
    await save();
    await pressBack();
    expect(screen).toHavePathname('/diary-edit');
  });

  test('연결하지 못하면 배너로 알리고, 글은 그대로이며 다시 저장할 수 있습니다(A49)', async () => {
    covers({ states: ['diary-edit:offline'] });
    const app = await openEdit();
    await write('끊긴 글');
    app.network.answer = () => Promise.reject(new OfflineError());
    await save();
    expect(screen.getByTestId('diary-edit.offline.notice')).toBeTruthy();
    expect(screen.queryByText(ko.errorOffline)).toBeNull();
    expect(body()).toHaveProp('value', '끊긴 글');
    app.network.answer = () => null;
    await saveAndWait();
    expect(screen).toHavePathname('/diary-view');
  });

  test('그날 열 편을 다 썼으면 이유를 알리고 글은 그대로입니다(D83 ②)', async () => {
    await openEdit(NEW_TODAY, undefined, 'diary-day-full');
    await write('열한 번째 일기');
    await save();
    expect(screen.getByText(ko.errorDiaryDayFull)).toBeTruthy();
    expect(screen).toHavePathname('/diary-edit');
    expect(body()).toHaveProp('value', '열한 번째 일기');
  });

  test('고른 질문이 그날의 후보에 없으면 알리고 첫 질문으로 돌아갑니다(A115)', async () => {
    const daily = dailyFixture();
    const [first, second] = daily.guideCandidates;
    if (!first || !second) throw new Error('후보가 모자랍니다');
    const gone = { ...second, messageKey: 'guide.gone' };
    const app = await openEdit(NEW_TODAY, (request) =>
      isGet(request, '/v1/daily/2026-10-13')
        ? jsonResponse({ ...daily, guideCandidates: [first, gone] })
        : null,
    );
    await swap();
    app.network.answer = () => null;
    await write('지켜야 할 글');
    await save();
    expect(screen.getByText(ko.errorClient)).toBeTruthy();
    expect(body()).toHaveProp('value', '지켜야 할 글');
    expect(question(questions[0])).toBeTruthy();
  });
});

describe('쓴 일기 고치기', () => {
  const EDIT = diaryPathOf('diary-edit', WRITTEN);
  const PATH = `/v1/diaries/${WRITTEN}`;

  test('그 글과 저장됨 상태이고, 질문을 바꾸거나 뗄 수 없습니다', async () => {
    await openEdit(EDIT);
    expect(body().props.value).toMatch(/^오랜만에/);
    expect(edit().getByLabelText(/^10월 월요일 12, .+일$/)).toBeTruthy();
    expect(swapButton()).toBeNull();
    expect(screen.queryByTestId('diary-edit.guide.remove')).toBeNull();
    await fireEvent(body(), 'focus');
    expect(status()).toHaveProp('accessibilityLabel', ko.diaryEditDraftStatusSaved);
  });

  test('보기에서 고치고 저장하면 고친 일기를 보이고, 뒤로 가면 목록도 바뀌어 있습니다', async () => {
    const app = await openWithNetwork();
    await goTo('diary-list');
    await fireEvent.press(screen.getByRole('button', { name: /^10월 12일/ }));
    await settleApp();
    await fireEvent.press(screen.getByRole('button', { name: ko.diaryViewEditAction }));
    await settleApp();
    await write('고친 글');
    await saveAndWait();
    expect(app.server.requestsOf('createDiary')).toHaveLength(0);
    expect(screen).toHavePathnameWithParams(diaryPathOf('diary-view', WRITTEN));
    expect(screen.getByText('고친 글')).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/diary-list');
    expect(screen.getByRole('button', { name: /^10월 12일.*고친 글/ })).toBeTruthy();
  });

  test('받지 못하면 오류이고 다시 시도할 수 있습니다', async () => {
    covers({ states: ['diary-edit:error'] });
    const app = await openEdit(EDIT, (request) =>
      isGet(request, PATH) ? Promise.reject(new OfflineError()) : null,
    );
    expect(edit().getByTestId('screen-state.error')).toBeTruthy();
    app.network.answer = () => null;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(body().props.value).toMatch(/^오랜만에/);
  });

  test('없는 일기면 안내만 있습니다', async () => {
    await openEdit(diaryPathOf('diary-edit', 'gone'));
    expect(screen.getByText(ko.errorDiaryNotFound)).toBeTruthy();
    expect(screen.queryByTestId('diary-edit.body.placeholder')).toBeNull();
    expect(saveButton()).toBeDisabled();
  });
});

test('날짜를 골라 쓰고, 태그로 모아 보고, 지우면 어디에도 남지 않습니다', async () => {
  await openWithNetwork();
  await goTo('diary-list');
  const row = () => screen.queryByRole('button', { name: /^10월 10일/ });
  expect(row()).toBeNull();
  await openPath(datedPathOf('diary-edit', '2026-10-10' as CalendarDate));
  await write('비가 그친 오후에 산책을 했다.');
  await saveAndWait();

  const [tag] = within(screen.getByTestId('diary-paper-tags')).getAllByRole('button');
  if (!tag) throw new Error('대표 태그가 없습니다');
  await fireEvent.press(tag);
  await settleApp();
  await press('explain-sheet.tag.diary-link');
  expect(screen).toHavePathname('/tag-diary');
  const collected = row();
  if (!collected) throw new Error('모아 보기에 새 일기가 없습니다');
  await fireEvent.press(collected);
  await settleApp();
  await fireEvent.press(screen.getByRole('button', { name: ko.diaryViewDeleteAction }));
  await settleApp();
  await fireEvent.press(screen.getByText(ko.diaryViewDeleteConfirmDelete));
  await settleApp();

  expect(screen).toHavePathname('/tag-diary');
  expect(row()).toBeNull();
  await back.press();
  await settleApp();
  // 그 아래 쌓여 있던 보기는 지운 일기입니다.
  expect(screen.getByText(ko.errorDiaryNotFound)).toBeTruthy();
  await back.press();
  await settleApp();
  expect(screen).toHavePathname('/diary-list');
  expect(row()).toBeNull();
});

describe('화면이 바뀌는 순간', () => {
  const HIDDEN = { includeHiddenElements: true };
  const writeToday = async () => {
    await openWithNetwork();
    await press('today.guide.cta');
    await write('비가 그친 오후');
    await saveAndWait();
  };

  test('오늘 질문 카드의 도장은 일기를 쓰고 돌아온 뒤에 찍힙니다', async () => {
    await writeToday();
    expect(screen.getByTestId('diary-view')).toBeTruthy();
    expect(screen.queryByText(ko.todayGuideCtaWritten, HIDDEN)).toBeNull();
    await back.press();
    await settleApp();
    expect(screen.getByText(ko.todayGuideCtaWritten)).toBeTruthy();
  });

  test('일기를 지우고 떠나는 동안 "찾지 못했어요"를 보이지 않습니다', async () => {
    await writeToday();
    await fireEvent.press(screen.getByRole('button', { name: ko.diaryViewDeleteAction }));
    await settleApp();
    await fireEvent.press(screen.getByText(ko.diaryViewDeleteConfirmDelete));
    await advanceTime(1);
    expect(screen.getByText('비가 그친 오후', HIDDEN)).toBeTruthy();
    expect(screen.queryByText(ko.errorDiaryNotFound, HIDDEN)).toBeNull();
    await settleApp();
    expect(screen).toHavePathname('/today');
    expect(screen.getByText(ko.todayGuideCta)).toBeTruthy();
  });
});
