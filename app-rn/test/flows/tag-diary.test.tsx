import { fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { jsonResponse } from '../support/fake-server';
import { measureWidths } from '../support/measure-layout';
import { endFlowTest, openPath, prepareFlowTest } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { taggedPathOf } from '@/core/ia/dated-path';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];
type Meaning = Schemas['RenderedText'];

const { ko } = messagesByLanguage;

beforeEach(() => {
  prepareFlowTest();
  measureWidths(40);
});
afterEach(endFlowTest);

const openTag = async (tag: string | undefined, answer?: Answer) => {
  const app = await openWithNetwork('member', answer);
  await openPath(tag ? taggedPathOf(tag) : '/tag-diary');
  return app;
};
const isTagged = (request: Request) =>
  isGet(request, '/v1/diaries') && request.url.includes('tag=');
const rows = () => screen.queryAllByRole('button', { name: /^10월 \d+일/ });

/** 사전에서 `termId`의 뜻을 바꿉니다. 비우면 뜻이 없는 용어입니다. */
const meaningAnswer =
  (termId: string, segments: Meaning['segments'] | undefined): Answer =>
  (request, server) =>
    isGet(request, '/v1/glossary')
      ? server.send(request).then(async (response) => {
          const glossary = (await response.json()) as Schemas['Glossary'];
          if (segments === undefined) Reflect.deleteProperty(glossary.meanings, termId);
          else glossary.meanings[termId] = { segments };
          return jsonResponse(glossary);
        })
      : null;

test('태그 이름과 뜻 아래에 그 태그의 일기만 있고, 줄에는 모아 본 태그를 빼고 보입니다(D47, D113 ①)', async () => {
  covers({ decisions: ['D47'] });
  await openTag('harmony');
  expectAppBarTitle('tag-diary', ko.tagDiaryBarTitle({ tag: '합' }));
  expect(screen.getByTestId('tag-diary.tag.meaning')).toBeTruthy();
  const labels = rows().map(({ props }) => String(props.accessibilityLabel));
  expect(labels.map((label) => label.slice(0, 7))).toEqual(['10월 12일', '10월 8일 ', '10월 2일 ']);
  expect(labels.filter((label) => /, 합(,|$)/.test(label))).toEqual([]);
  // 그날의 다른 태그와 성격은 그대로입니다.
  expect(labels[1]).toMatch(/도화$/);
  expect(labels[0]).toContain(ko.dayKindGwiinDay);
});

test('줄을 누르면 그 일기를 봅니다', async () => {
  covers({ exits: ['tag-diary>diary-view'] });
  await openTag('harmony');
  const [first] = rows();
  if (!first) throw new Error('줄이 없습니다');
  await fireEvent.press(first);
  await settleApp();
  expect(screen).toHavePathnameWithParams('/diary-view?id=7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001');
});

test('뜻 속의 용어를 누르면 풀이 시트가 열립니다', async () => {
  covers({ exits: ['tag-diary>explain-sheet'] });
  await openTag(
    'harmony',
    meaningAnswer('tag.harmony', [{ text: '충', term: 'tag.clash' }, { text: '의 반대입니다.' }]),
  );
  const meaning = within(screen.getByTestId('tag-diary.tag.meaning'));
  await fireEvent.press(meaning.getByRole('button', { name: /충/ }));
  await settleApp();
  expect(screen.getByTestId('explain-sheet')).toBeTruthy();
});

test('그 태그의 일기가 없으면 안내이고, 뜻이 없으면 뜻 줄도 없습니다', async () => {
  covers({ states: ['tag-diary:empty'] });
  await openTag('hwagae', meaningAnswer('tag.hwagae', undefined));
  expectAppBarTitle('tag-diary', ko.tagDiaryBarTitle({ tag: '화개' }));
  expect(screen.getByText(ko.tagDiaryEmptyBody)).toBeTruthy();
  expect(screen.queryByTestId('tag-diary.tag.meaning')).toBeNull();
});

test('태그 없이 열면 목록을 묻지 않고 안내만 있습니다', async () => {
  let asked = 0;
  await openTag(undefined, (request) => {
    if (isGet(request, '/v1/diaries') && request.url.includes('limit=30')) asked += 1;
    return null;
  });
  expect(screen.getByText(ko.tagDiaryEmptyBody)).toBeTruthy();
  expect(asked).toBe(0);
});

test('받는 동안은 뼈대입니다', async () => {
  covers({ states: ['tag-diary:loading'] });
  await openTag('harmony', (request) => (isTagged(request) ? new Promise(() => undefined) : null));
  const list = within(screen.getByTestId('tag-diary'));
  expect(list.getByTestId('screen-state.loading')).toBeTruthy();
  expect(rows()).toHaveLength(0);
});

test('받지 못하면 오류이고 다시 시도할 수 있습니다', async () => {
  covers({ states: ['tag-diary:error'] });
  const app = await openTag('harmony', (request) =>
    isTagged(request) ? Promise.reject(new OfflineError()) : null,
  );
  expect(rows()).toHaveLength(0);
  app.network.answer = () => null;
  await fireEvent.press(screen.getByText(ko.actionRetry));
  await settleApp();
  expect(rows()).toHaveLength(3);
});
