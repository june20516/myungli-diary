import { fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { type Answer, isGet, openWithNetwork, writeDiary } from '../support/diary-flow';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { endFlowTest, goTo, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type DiaryList = components['schemas']['DiaryList'];

const { ko } = messagesByLanguage;
const LIST = '/v1/diaries';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

const openList = async (scenario?: string, answer?: Answer) => {
  const app = await openWithNetwork(scenario, answer);
  await goTo('diary-list');
  return app;
};
const goBack = async () => {
  await back.press();
  await settleApp();
};

/** 목록 응답을 바꿔 답합니다. */
const listAnswer =
  (change: (list: DiaryList) => void): Answer =>
  (request, server) =>
    isGet(request, LIST)
      ? server.send(request).then(async (response) => {
          const list = (await response.json()) as DiaryList;
          change(list);
          return jsonResponse(list);
        })
      : null;

const diaryLink = () => screen.getByTestId('explain-sheet.tag.diary-link');

/** 줄의 카드. 이름이 날짜로 시작합니다. */
const rowOf = (day: string) => screen.getByRole('button', { name: new RegExp(`^10월 ${day}일`) });
const labelOf = (day: string): string => String(rowOf(day).props.accessibilityLabel);
const cards = () => screen.getAllByTestId('diary-card', { includeHiddenElements: true });
const pickButton = () => screen.queryByTestId('diary-list.pick-date.cta');
const confirmButton = () => screen.getByTestId('diary-list.pick-date.confirm');

describe('목록', () => {
  test('달 머리 아래에 최근 날짜부터, 날의 성격과 그날 태그를 모두 보입니다(D115)', async () => {
    await openList();
    expectAppBarTitle('diary-list', ko.diaryListBarTitle);
    expect(screen.getByRole('header', { name: '2026년 10월' })).toBeTruthy();
    expect(cards()).toHaveLength(4);
    expect(labelOf('12')).toContain(ko.dayKindGwiinDay);
    expect(labelOf('12')).toMatch(/합, .+$/);
    // 대표 태그가 아닌 그날 태그(역마)도 있습니다.
    expect(labelOf('5')).toMatch(/충, 역마$/);
    // 마지막 날에는 흐름 줄이 없습니다.
    expect(screen.getAllByTestId('diary-rail', { includeHiddenElements: true })).toHaveLength(3);
  });

  test('쓸 때 기록한 성격이 먼저이고, 기록이 없는 일기만 달 길흉에서 찾습니다(A89, D96)', async () => {
    const app = await openWithNetwork();
    await writeDiary(app.server, { date: '2026-10-11', body: '새로 쓴 일기' });
    // 달 길흉에서 11일은 기신일입니다. 기록한 용신일이 보여야 합니다.
    await goTo('diary-list');
    expect(labelOf('11')).toContain(ko.dayKindYongsinDay);
    expect(labelOf('12')).toContain(ko.dayKindGwiinDay);
  });

  test('달 길흉을 받지 못해도 기록한 성격은 보입니다', async () => {
    const app = await openWithNetwork('member', (request) =>
      pathOfRequest(request).startsWith('/v1/calendar/')
        ? Promise.reject(new OfflineError())
        : null,
    );
    await writeDiary(app.server, { date: '2026-10-11', body: '새로 쓴 일기' });
    await goTo('diary-list');
    expect(labelOf('11')).toContain(ko.dayKindYongsinDay);
    expect(labelOf('12')).not.toContain(ko.dayKindGwiinDay);
  });

  test('모두 기록이 있으면 달 길흉을 묻지 않습니다', async () => {
    const app = await openList(
      'member',
      listAnswer(({ items }) => {
        for (const item of items) item.dayKind = 'ordinary_day';
      }),
    );
    expect(app.server.requestsOf('getCalendar')).toHaveLength(0);
  });

  test('사전에 없는 태그는 그리지 않고 한 번만 보고합니다(D76)', async () => {
    const app = await openList(
      'member',
      listAnswer(({ items }) => {
        for (const item of items) item.allTags = [{ key: 'not_in_table', polarity: 'neutral' }];
      }),
    );
    expect(labelOf('12')).not.toContain('not_in_table');
    expect(app.reporter.errors).toEqual([
      { errorType: 'MissingDictionaryEntry', code: 'tag.not_in_table' },
    ]);
  });
});

describe('같은 날 여러 편', () => {
  test('한 카드로 묶고, 줄을 누르면 그 일기를 봅니다', async () => {
    const app = await openList('diary-day-full');
    const [group] = cards();
    if (!group) throw new Error('카드가 없습니다');
    const lines = within(group).getAllByRole('button', { name: /^\d{2}:\d{2}, / });
    expect(lines).toHaveLength(10);
    const [fourth] = lines.slice(3);
    if (fourth) await fireEvent.press(fourth);
    await settleApp();
    const answer = await app.server.send(
      new Request(`http://localhost${LIST}?from=2026-10-13&to=2026-10-13`),
    );
    const { items } = (await answer.json()) as DiaryList;
    expect(screen).toHavePathnameWithParams(`/diary-view?id=${String(items[3]?.id)}`);
  });

  test('묶음은 처음 기록된 성격을 씁니다', async () => {
    await openList(
      'diary-day-full',
      listAnswer(({ items }) => {
        const today = items.filter(({ date }) => date === '2026-10-13');
        for (const item of today) delete item.dayKind;
        const [, second] = today;
        if (second) second.dayKind = 'gwiin_day';
      }),
    );
    const [group] = cards();
    if (!group) throw new Error('카드가 없습니다');
    expect(within(group).getByRole('button', { name: ko.dayKindGwiinDay })).toBeTruthy();
  });

  test('다음 쪽에 이어지는 같은 날은 같은 카드로 커집니다', async () => {
    // 한 쪽에 넷이라 오늘 열 편이 세 쪽에 걸칩니다.
    await openList('diary-day-full', pageSizeAnswer(4));
    const scroll = screen.getByTestId('diary-days');
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { height: 700 } } });
    for (const height of [500, 900]) {
      await fireEvent(scroll, 'contentSizeChange', 390, height);
      await settleApp();
    }
    const [group] = cards();
    if (!group) throw new Error('카드가 없습니다');
    expect(within(group).getAllByRole('button', { name: /^\d{2}:\d{2}, / })).toHaveLength(10);
  });
});

/** server가 한 쪽에 `size`편씩 주게 합니다. */
const pageSizeAnswer =
  (size: number): Answer =>
  (request, server) => {
    if (!isGet(request, LIST)) return null;
    const url = new URL(request.url);
    if (url.searchParams.get('limit') !== '30') return null;
    url.searchParams.set('limit', String(size));
    return server.send(new Request(url, request));
  };

describe('다음 쪽', () => {
  /** 목록의 높이는 700, 내용은 2000입니다. */
  async function layOut() {
    const scroll = screen.getByTestId('diary-days');
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { height: 700 } } });
    await fireEvent(scroll, 'contentSizeChange', 390, 2000);
    await settleApp();
  }
  const scrollTo = async (y: number) => {
    await fireEvent.scroll(screen.getByTestId('diary-days'), {
      nativeEvent: {
        contentOffset: { x: 0, y },
        contentSize: { width: 390, height: 2000 },
        layoutMeasurement: { width: 390, height: 700 },
      },
    });
    await settleApp();
  };

  test('끝에 가까워지면 이어 받습니다', async () => {
    await openWithNetwork('member', pageSizeAnswer(2));
    await goTo('diary-list');
    await layOutTall();
    expect(cards()).toHaveLength(2);
    await scrollTo(1300);
    expect(cards()).toHaveLength(4);
  });

  /** 첫 배치부터 내용이 깁니다. */
  async function layOutTall() {
    await fireEvent(screen.getByTestId('diary-days'), 'contentSizeChange', 390, 2000);
    await layOut();
  }

  test('받지 못하면 받아 둔 목록 아래에 다시 시도를 두고, 스스로 다시 묻지 않습니다', async () => {
    const pages = pageSizeAnswer(2);
    let asked = 0;
    const app = await openWithNetwork('member', (request, server) => {
      if (!isGet(request, LIST) || !request.url.includes('cursor')) return pages(request, server);
      asked += 1;
      return Promise.reject(new OfflineError());
    });
    await goTo('diary-list');
    await layOutTall();
    await scrollTo(1300);
    await scrollTo(1290);
    expect(asked).toBe(1);
    expect(cards()).toHaveLength(2);
    expect(screen.queryByText(ko.noticeOffline)).toBeNull();

    app.network.answer = pages;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(cards()).toHaveLength(4);
    expect(screen.queryByText(ko.actionRetry)).toBeNull();
  });
});

describe('화면의 상태', () => {
  test('받는 동안은 뼈대이고 쓰기 버튼이 없습니다', async () => {
    covers({ states: ['diary-list:loading'] });
    await openList('member', (request) =>
      isGet(request, LIST) && request.url.includes('limit=30')
        ? new Promise(() => undefined)
        : null,
    );
    expect(screen.getByTestId('screen-state.loading')).toBeTruthy();
    expect(pickButton()).toBeNull();
  });

  test('받지 못하면 오류이고, 다시 시도하면 목록과 쓰기 버튼이 나옵니다', async () => {
    covers({ states: ['diary-list:error'] });
    const app = await openList('member', (request) =>
      isGet(request, LIST) ? Promise.reject(new OfflineError()) : null,
    );
    expect(pickButton()).toBeNull();
    app.network.answer = () => null;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(cards()).toHaveLength(4);
    expect(pickButton()).toBeTruthy();
  });

  test('쓴 일기가 없으면 안내 아래에만 쓰기 버튼이 있습니다', async () => {
    covers({ states: ['diary-list:empty'] });
    await openList('member', (request) =>
      isGet(request, LIST) ? jsonResponse({ items: [] }) : null,
    );
    const empty = screen.getByTestId('diary-list.empty.body');
    expect(empty).toBeTruthy();
    expect(screen.getByText(ko.diaryListEmptyBody)).toBeTruthy();
    expect(screen.getAllByTestId('diary-list.pick-date.cta')).toHaveLength(1);
  });

  test('돌아올 때마다 다시 묻고, 받지 못하면 받아 둔 목록 위에 알립니다', async () => {
    covers({ states: ['diary-list:offline'] });
    const app = await openList();
    app.network.answer = (request) =>
      isGet(request, LIST) ? Promise.reject(new OfflineError()) : null;
    await goTo('today');
    await goTo('diary-list');
    expect(cards()).toHaveLength(4);
    expect(within(screen.getByTestId('diary-list')).getByText(ko.noticeOffline)).toBeTruthy();
  });
});

describe('줄에서 여는 것', () => {
  test('줄은 그 일기를, 태그는 뜻 시트를 엽니다. 시트에서 그 태그의 일기를 모아 봅니다', async () => {
    covers({
      exits: ['diary-list>diary-view', 'diary-list>explain-sheet', 'explain-sheet>tag-diary'],
    });
    await openList();
    await fireEvent.press(rowOf('8'));
    await settleApp();
    expect(screen).toHavePathnameWithParams('/diary-view?id=7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a002');
    await goBack();

    await openTag('12', '합');
    expect(screen).toHavePathnameWithParams('/diary-list');
    await fireEvent.press(diaryLink());
    await settleApp();
    expect(screen).toHavePathnameWithParams('/tag-diary?tag=harmony');
  });

  test('날의 성격은 뜻만 있고 모아 보는 링크가 없습니다', async () => {
    await openList();
    await openTag('12', ko.dayKindGwiinDay);
    const sheet = screen.getByTestId('explain-sheet');
    expect(within(sheet).getAllByLabelText(new RegExp(ko.dayKindGwiinDay))).not.toHaveLength(0);
    expect(within(sheet).queryByTestId('explain-sheet.tag.diary-link')).toBeNull();
  });

  test.each([
    ['gosin', '고신'],
    ['gwasuk', '과숙'],
    ['wonjin', '원진'],
  ])(
    '뜻 시트에는 마무리 한 줄이 있고 모아보기에는 없습니다(D124 ③, V120): %s',
    async (key, label) => {
      covers({ decisions: ['D124'] });
      await openList(
        'member',
        listAnswer(({ items }) => {
          const [first] = items;
          if (first) first.allTags = [{ key, polarity: 'bad' }];
        }),
      );
      await openTag('12', label);
      const note = () => screen.queryByTestId('weighing-note');
      expect(note()).toBeTruthy();
      await fireEvent.press(diaryLink());
      await settleApp();
      expectAppBarTitle('tag-diary', ko.tagDiaryBarTitle({ tag: label }));
      expect(screen.getByTestId('tag-diary.tag.meaning')).toBeTruthy();
      expect(within(screen.getByTestId('tag-diary')).queryByTestId('weighing-note')).toBeNull();
    },
  );
});

/** 스크린리더의 추가 동작과 같은 길로 줄 안의 태그를 엽니다. */
async function openTag(day: string, name: string): Promise<void> {
  await fireEvent(rowOf(day), 'accessibilityAction', { nativeEvent: { actionName: name } });
  await settleApp();
}

describe('날짜 골라 쓰기', () => {
  const dateCell = (day: string) =>
    screen.getByRole('cell', { name: new RegExp(`^10월 ${day}일`) });
  const pick = async (day: string) => {
    await fireEvent.press(dateCell(day));
    await settleApp();
  };

  test('오늘이 골라져 있고 미래는 고를 수 없습니다. 고르면 그날의 새 일기입니다(D49)', async () => {
    covers({ exits: ['diary-list>diary-edit'], decisions: ['D49'] });
    await openList();
    await press('diary-list.pick-date.cta');
    expect(confirmButton()).toHaveTextContent(ko.diaryListPickDateConfirm({ date: '10월 13일' }));
    await pick('20');
    expect(confirmButton()).toHaveTextContent(ko.diaryListPickDateConfirm({ date: '10월 13일' }));
    await press('diary-list.pick-date.confirm');
    expect(screen).toHavePathnameWithParams('/diary-edit?date=2026-10-13');
  });

  test('이미 쓴 날은 도장으로 알리고, 그날도 새 일기를 씁니다(D83)', async () => {
    await openList();
    await press('diary-list.pick-date.cta');
    expect(
      screen.getByRole('cell', { name: `10월 12일 월요일, ${ko.dayCellDiaryWritten}` }),
    ).toBeTruthy();
    await pick('12');
    await press('diary-list.pick-date.confirm');
    expect(screen).toHavePathnameWithParams('/diary-edit?date=2026-10-12');
  });

  test('시트가 열린 동안 되돌아온 날은 다시 묻지 않습니다', async () => {
    const asked: string[] = [];
    await openList('member', (request) => {
      const query = new URL(request.url).searchParams;
      if (isGet(request, LIST) && query.get('from') === query.get('to') && query.has('from')) {
        asked.push(String(query.get('from')));
      }
      return null;
    });
    await press('diary-list.pick-date.cta');
    for (const day of ['12', '8', '12', '8']) await pick(day);
    expect(asked.filter((date) => date !== '2026-10-13')).toEqual(['2026-10-12', '2026-10-08']);
  });

  test('열 편을 다 쓴 날은 버튼이 꺼지고, 다른 날을 고르면 켜집니다(D83 ②)', async () => {
    await openList('diary-day-full');
    await press('diary-list.pick-date.cta');
    expect(confirmButton()).toHaveTextContent(ko.diaryListPickDateConfirmFull);
    expect(confirmButton()).toBeDisabled();
    await pick('12');
    expect(confirmButton()).toHaveTextContent(ko.diaryListPickDateConfirm({ date: '10월 12일' }));
    expect(confirmButton()).toBeEnabled();
  });
});
