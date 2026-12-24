import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { type Answer, isGet, openWithNetwork, writeDiary } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import { endFlowTest, goTo, openPath, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import { diaryPathOf } from '@/core/ia/dated-path';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const WRITTEN = '7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001';
const PATH = `/v1/diaries/${WRITTEN}`;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

/** 오늘 화면 위에 일기 보기를 쌓아 엽니다. */
async function openView(id = WRITTEN, answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  await openPath(diaryPathOf('diary-view', id));
  return app;
}
const paper = () => screen.queryByTestId('diary-paper');
const editButton = () => screen.queryByRole('button', { name: ko.diaryViewEditAction });
const removeButton = () => screen.getByRole('button', { name: ko.diaryViewDeleteAction });
const askRemoving = async () => {
  await fireEvent.press(removeButton());
  await settleApp();
};
const confirmRemoving = async () => {
  await fireEvent.press(screen.getByText(ko.diaryViewDeleteConfirmDelete));
  await settleApp();
};
const isRemoval = (request: Request) =>
  request.method === 'DELETE' && pathOfRequest(request) === PATH;

describe('일기 한 편', () => {
  test('날짜가 제목이고 본문과 대표 태그가 있습니다. 기록하지 않은 성격은 메우지 않습니다(D90 ①)', async () => {
    await openView();
    expectAppBarTitle('diary-view', ko.diaryViewBarTitle({ date: '10월 12일' }));
    expect(screen.getByText(/^오랜만에 연락이 온 친구와/)).toBeTruthy();
    expect(within(screen.getByTestId('diary-paper-tags')).getByLabelText('합')).toBeTruthy();
    expect(screen.queryByTestId('diary-view.character.label')).toBeNull();
    expect(editButton()).toBeTruthy();
  });

  test('쓸 때 기록한 성격은 태그만 보이고, 누르면 뜻 시트가 열립니다', async () => {
    covers({ exits: ['diary-view>explain-sheet'] });
    const app = await openWithNetwork();
    const { id } = await writeDiary(app.server, { date: '2026-10-13', body: '오늘 쓴 일기' });
    await openPath(diaryPathOf('diary-view', id));
    const character = within(screen.getByTestId('diary-view.character.label'));
    await fireEvent.press(character.getByLabelText(ko.dayKindYongsinDay));
    await settleApp();
    expect(screen.getByTestId('explain-sheet')).toBeTruthy();
    expect(screen.queryByTestId('explain-sheet.tag.diary-link')).toBeNull();
  });

  test('대표 태그의 뜻 시트에서 그 태그의 일기를 모아 봅니다', async () => {
    covers({ exits: ['diary-view>explain-sheet', 'explain-sheet>tag-diary'] });
    await openView();
    await fireEvent.press(within(screen.getByTestId('diary-paper-tags')).getByLabelText('합'));
    await settleApp();
    await press('explain-sheet.tag.diary-link');
    expect(screen).toHavePathnameWithParams('/tag-diary?tag=harmony');
  });

  test('뜻 시트는 사전을 받는 동안 뼈를, 받지 못하면 오류를 보이고, 다시 시도하면 뜻입니다', async () => {
    covers({ states: ['explain-sheet:loading', 'explain-sheet:error'] });
    let fail: (() => void) | undefined;
    let isDown = true;
    const app = await openWithNetwork('member', (request) =>
      isDown && isGet(request, '/v1/glossary')
        ? new Promise<Response>((resolve) => {
            fail = () => {
              resolve(problemResponse(503, 'internal'));
            };
          })
        : null,
    );
    const { id } = await writeDiary(app.server, { date: '2026-10-13', body: '오늘 쓴 일기' });
    await openPath(diaryPathOf('diary-view', id));
    const character = within(screen.getByTestId('diary-view.character.label'));
    await fireEvent.press(character.getByLabelText(ko.dayKindYongsinDay));
    await advanceTime(1000);
    const sheet = () => within(screen.getByTestId('explain-sheet'));
    expect(sheet().getByTestId('screen-state.loading')).toBeTruthy();

    isDown = false;
    await act(() => fail?.());
    await settleApp();
    expect(sheet().getByTestId('screen-state.error')).toBeTruthy();
    await fireEvent.press(sheet().getByText(ko.actionRetry));
    await settleApp();
    expect(sheet().getByTestId('explain-sheet.term.meaning')).toBeTruthy();
  });

  test('고치기는 이 화면을 그 일기의 쓰기 화면으로 바꿉니다', async () => {
    covers({ exits: ['diary-view>diary-edit'] });
    await openView();
    const button = editButton();
    if (button) await fireEvent.press(button);
    await settleApp();
    expect(screen).toHavePathnameWithParams(diaryPathOf('diary-edit', WRITTEN));
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/today');
  });
});

describe('지우기(A50)', () => {
  test('확인하면 지우고 앞 화면으로 돌아가 알립니다', async () => {
    covers({ decisions: ['A50'] });
    const app = await openView();
    await askRemoving();
    expect(screen.getByText(ko.diaryViewDeleteConfirm)).toBeTruthy();
    await confirmRemoving();
    expect(app.server.requestsOf('deleteDiary')).toHaveLength(1);
    expect(screen).toHavePathname('/today');
    expect(screen.getByText(ko.diaryViewDeleted)).toBeTruthy();
  });

  test('취소하면 그대로입니다', async () => {
    const app = await openView();
    await askRemoving();
    await fireEvent.press(screen.getByText(ko.diaryViewDeleteConfirmCancel));
    await settleApp();
    expect(app.server.requestsOf('deleteDiary')).toHaveLength(0);
    expect(paper()).toBeTruthy();
  });

  test('이미 없는 일기면 그렇게 알리고 앞 화면으로 돌아갑니다', async () => {
    await openView(WRITTEN, (request) =>
      isRemoval(request) ? problemResponse(404, 'diary.not_found') : null,
    );
    await askRemoving();
    await confirmRemoving();
    expect(screen).toHavePathname('/today');
    expect(screen.getByText(ko.errorDiaryNotFound)).toBeTruthy();
  });

  test('지우지 못하면 이유를 알리고 이 화면에 있습니다. 뒤로 갈 수 있습니다', async () => {
    await openView(WRITTEN, (request) =>
      isRemoval(request) ? Promise.reject(new OfflineError()) : null,
    );
    await askRemoving();
    await confirmRemoving();
    expect(screen).toHavePathname('/diary-view');
    expect(screen.getByText(ko.errorOffline)).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/today');
  });

  test('지우는 동안에는 뒤로 갈 수 없습니다', async () => {
    const removal = Promise.withResolvers<undefined>();
    await openView(WRITTEN, (request, server) =>
      isRemoval(request) ? removal.promise.then(() => server.send(request)) : null,
    );
    await askRemoving();
    await confirmRemoving();
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/diary-view');
    await act(async () => {
      removal.resolve(undefined);
      await removal.promise;
    });
    await settleApp();
    expect(screen).toHavePathname('/today');
  });

  test('목록에서 열어 지우면 목록에서도 사라집니다', async () => {
    await openWithNetwork();
    await goTo('diary-list');
    await fireEvent.press(screen.getByRole('button', { name: /^10월 12일/ }));
    await settleApp();
    await askRemoving();
    await confirmRemoving();
    expect(screen).toHavePathname('/diary-list');
    expect(screen.queryByRole('button', { name: /^10월 12일/ })).toBeNull();
    expect(screen.getByRole('button', { name: /^10월 8일/ })).toBeTruthy();
  });
});

describe('보여 줄 일기가 없을 때', () => {
  test.each([
    ['없는 일기', 'gone', 1],
    ['id 없이 연 화면', undefined, 0],
  ])('%s: 안내만 있고 고치기와 지우기가 없습니다', async (_name, id, requests) => {
    const app = await openWithNetwork();
    await openPath(id ? diaryPathOf('diary-view', id) : '/diary-view');
    expect(screen.getByText(ko.errorDiaryNotFound)).toBeTruthy();
    expect(editButton()).toBeNull();
    expect(app.server.requestsOf('getDiary')).toHaveLength(requests);
  });

  test('받는 동안은 뼈대입니다', async () => {
    covers({ states: ['diary-view:loading'] });
    await openView(WRITTEN, (request) =>
      isGet(request, PATH) ? new Promise(() => undefined) : null,
    );
    const view = within(screen.getByTestId('diary-view'));
    expect(view.getByTestId('screen-state.loading')).toBeTruthy();
    expect(editButton()).toBeNull();
  });

  test('받지 못하면 오류이고 다시 시도할 수 있습니다', async () => {
    covers({ states: ['diary-view:error'] });
    const app = await openView(WRITTEN, (request) =>
      isGet(request, PATH) ? Promise.reject(new OfflineError()) : null,
    );
    expect(paper()).toBeNull();
    app.network.answer = () => null;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(paper()).toBeTruthy();
  });
});
