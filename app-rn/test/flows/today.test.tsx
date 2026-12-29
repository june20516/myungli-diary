import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { dailyFixture, glossaryFixture } from '../support/account-data';
import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { measureWidths } from '../support/measure-layout';
import { endFlowTest, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

type Daily = ReturnType<typeof dailyFixture>;
type Answer = (request: Request) => Response | undefined | Promise<Response | undefined>;

/** `answer`가 답하지 않는 요청은 시나리오의 server가 답합니다. */
const openToday = (scenario = 'member', answer: Answer = () => undefined) =>
  openScenario(scenario, (server) => ({
    device: KOREAN_DEVICE,
    send: async (request) => (await answer(request)) ?? server.send(request),
  }));

const isDaily = (request: Request) =>
  request.method === 'GET' && pathOfRequest(request).startsWith('/v1/daily/');

/** 그날 응답을 바꿔 답합니다. */
const dailyAnswer =
  (change: (daily: Daily) => void, scenario?: string): Answer =>
  (request) => {
    if (!isDaily(request)) return undefined;
    const daily = dailyFixture(scenario);
    change(daily);
    return jsonResponse(daily);
  };

/** 서울 현지 시각 `wall`에서 시작해 시험의 가짜 시계와 함께 흐르는 시계. */
function clockFrom(wall: string) {
  const offset = Date.parse(`${wall}:00+09:00`) - Date.now();
  return { now: () => new Date(Date.now() + offset), advances: true };
}
const MINUTE = 60_000;

const goBack = async () => {
  await back.press();
  await settleApp();
};
type Element = ReturnType<typeof screen.getByTestId>;
const textOf = ({ children }: Element): string =>
  children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
const sectionTitles = () =>
  screen
    .getByTestId('today.scroll')
    .queryAll(
      ({ props }) =>
        props.accessibilityRole === 'header' ||
        (props.accessible === true && props.role === 'heading'),
    )
    .map((header) => (header.props.accessibilityLabel as string | undefined) ?? textOf(header));
const reaction = () => screen.getByTestId('today.reaction.label');
const isReactionOn = () => (reaction().props.accessibilityState as { checked: boolean }).checked;

test('날짜 머리와 섹션을 순서대로 보입니다', async () => {
  await openToday();
  expectAppBarTitle('today', ko.todayBarTitle);
  expect(sectionTitles()).toEqual([
    '10월 13일 화요일, 음력 9월 3일, 경신일',
    ...[ko.todayFortuneTitle, ko.todayFeaturedTitle, ko.todayLuckyTitle],
    ...[ko.todayEventTitle, ko.todayGuideTitle],
  ]);
  const names = (testID: string) =>
    within(screen.getByTestId(testID))
      .getAllByRole('button')
      .map(({ props }) => props.accessibilityLabel as string);
  expect(names('today.character.label')).toEqual([ko.dayKindYongsinDay]);
  expect(names('today.ten-god.label')).toEqual(['비겁']);
  expect(names('today.featured')).toEqual(['합', '비겁이 많은 날']);
  expect(names('lucky-row')).toEqual([
    '행운 색, 초록',
    `행운 방향, ${ko.direction8E}`,
    '행운 숫자, 3',
    '낮의 길한 시간, 15:30~17:30',
    '밤의 길한 시간, 오늘 밤 01:30~03:30',
  ]);
  expect(screen.getByTestId('today.fortune.support')).toBeTruthy();
  expect(screen.getByTestId('today.guide.cta')).toHaveTextContent(ko.todayGuideCta);
  expect(screen.queryByText(ko.noticeOffline)).toBeNull();
  expect(screen.queryByTestId('today.time-unknown')).toBeNull();
});

test('받는 동안 뼈를 보이고 공유 버튼은 없습니다', async () => {
  covers({ states: ['today:loading'] });
  let release: (response: Response) => void = () => undefined;
  await openToday('member', (request) =>
    isDaily(request)
      ? new Promise<Response>((resolve) => {
          release = resolve;
        })
      : undefined,
  );
  expect(screen.getByRole('progressbar')).toBeTruthy();
  expect(screen.queryByTestId('today.share')).toBeNull();

  await act(() => {
    release(jsonResponse(dailyFixture()));
  });
  await settleApp();
  expect(screen.queryByRole('progressbar')).toBeNull();
  expect(screen.getByTestId('today.share')).toBeTruthy();
});

describe('받지 못하면', () => {
  test('오류와 다시 시도를 보입니다', async () => {
    covers({ states: ['today:error'] });
    const app = await openToday('daily-error');
    const before = app.server.requestsOf('getDaily').length;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(app.server.requestsOf('getDaily')).toHaveLength(before + 1);
  });

  test('연결이 없고 받아 둔 것도 없으면 오프라인 안내이고, 다시 시도하면 보입니다', async () => {
    covers({ states: ['today:offline'] });
    let isOnline = false;
    await openToday('member', (request) =>
      isOnline || !isDaily(request) ? undefined : Promise.reject(new OfflineError()),
    );
    expect(screen.getByText(ko.errorOffline)).toBeTruthy();
    isOnline = true;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(screen.getByTestId('today.fortune.head')).toBeTruthy();
  });

  test('이름 사전만 실패했으면 사전만 다시 받습니다', async () => {
    let isOnline = false;
    const app = await openToday('member', (request) =>
      isOnline || pathOfRequest(request) !== '/v1/glossary'
        ? undefined
        : Promise.reject(new OfflineError()),
    );
    isOnline = true;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(screen.getByTestId('today.fortune.head')).toBeTruthy();
    expect(app.server.requestsOf('getDaily')).toHaveLength(1);
  });
});

test('태어난 시간을 모르면 날짜 머리 아래에 알립니다', async () => {
  covers({ states: ['today:time-unknown'] });
  await openToday('member-time-unknown');
  expect(
    within(screen.getByTestId('today.time-unknown')).getByText(ko.sajuChartTimeUnknownNotice),
  ).toBeTruthy();
});

test('그리지 못한 대표 태그는 한 번만 보고하고, 모두 못 그리면 섹션째 없습니다(D76)', async () => {
  const app = await openToday(
    'member',
    dailyAnswer(({ tags }) => {
      tags.featured = [{ key: 'not_in_table', polarity: 'neutral' }];
    }),
  );
  expect(sectionTitles()).not.toContain(ko.todayFeaturedTitle);
  expect(screen.getByTestId('today.fortune.body')).toBeTruthy();
  expect(app.reporter.errors).toEqual([
    { errorType: 'MissingDictionaryEntry', code: 'tag.not_in_table' },
  ]);
});

test('대표 태그가 없는 날은 안내 한 줄이고 보조 문장이 없습니다(D112)', async () => {
  await openToday(
    'member',
    dailyAnswer(({ tags }) => {
      tags.featured = [];
    }),
  );
  expect(screen.getByTestId('today.featured.empty')).toHaveTextContent(ko.todayFeaturedEmpty);
  expect(screen.queryByTestId('today.fortune.support')).toBeNull();
});

describe('총운의 좋아요', () => {
  test('누르면 바로 켜지고 PUT이 한 번 갑니다', async () => {
    const app = await openToday();
    expect(reaction()).toHaveProp('accessibilityLabel', ko.todayReactionLabel);
    await fireEvent.press(reaction());
    expect(isReactionOn()).toBe(true);
    expect(reaction()).toHaveProp('accessibilityLabel', ko.todayReactionLabelSelected);
    await settleApp();
    expect(app.server.requestsOf('putReaction')).toHaveLength(1);
    expect(isReactionOn()).toBe(true);
  });

  test('실패하면 되돌리고 토스트로 알립니다', async () => {
    let answerNow: () => void = () => undefined;
    await openToday('reaction-failed', async (request) => {
      if (request.method === 'PUT') {
        await new Promise<void>((resolve) => {
          answerNow = resolve;
        });
      }
      return undefined;
    });
    await fireEvent.press(reaction());
    expect(isReactionOn()).toBe(true);
    await act(() => {
      answerNow();
    });
    await settleApp();
    expect(isReactionOn()).toBe(false);
    expect(screen.getByLabelText(ko.errorServiceUnavailable)).toBeTruthy();
  });

  test('반응할 수 없는 문장이면 버튼이 없습니다', async () => {
    await openToday(
      'member',
      dailyAnswer(({ fortune }) => {
        fortune.head.reactable = false;
      }),
    );
    expect(screen.queryByTestId('today.reaction.label')).toBeNull();
  });
});

describe('오늘의 일기(D83)', () => {
  test('쓰러 갔다 돌아오면 오늘 일기를 다시 받습니다', async () => {
    covers({ exits: ['today>diary-edit'] });
    const app = await openToday();
    const before = app.server.requestsOf('listDiaries').length;
    await press('today.guide.cta');
    expect(screen.getByTestId('diary-edit')).toBeTruthy();
    expect(screen).toHavePathnameWithParams('/diary-edit?date=2026-10-13');
    await goBack();
    expect(app.server.requestsOf('listDiaries')).toHaveLength(before + 1);
  });

  test('쓴 일기의 줄을 누르면 그 일기를 엽니다', async () => {
    covers({ exits: ['today>diary-view'] });
    await openToday('diary-written');
    expect(screen.getByTestId('today.guide.cta')).toHaveTextContent(ko.todayGuideCtaWritten);
    const [first] = within(screen.getByTestId('diary-entries-card')).getAllByRole('button');
    if (!first) throw new Error('일기 줄이 있어야 합니다');
    await fireEvent.press(first);
    await settleApp();
    expect(screen.getByTestId('diary-view')).toBeTruthy();
    expect(screen).toHavePathname('/diary-view');
  });

  test('상한까지 썼으면 버튼이 꺼집니다', async () => {
    await openToday('diary-day-full');
    const button = screen.getByTestId('today.guide.cta');
    expect(button).toHaveTextContent(ko.todayGuideCtaFull);
    expect(button).toBeDisabled();
  });

  test('받지 못하면 쓰지 않은 날로 봅니다', async () => {
    await openToday('member', (request) =>
      pathOfRequest(request) === '/v1/diaries' ? Promise.reject(new OfflineError()) : undefined,
    );
    expect(screen.getByTestId('today.guide.cta')).toHaveTextContent(ko.todayGuideCta);
    expect(screen.queryByTestId('diary-entries-card')).toBeNull();
  });
});

describe('오늘의 일정(A35)', () => {
  const summary = () => screen.getByTestId('today.event.summary');

  test('다음 일정을 보이고, 누르면 그날 시트가 열립니다', async () => {
    covers({ exits: ['today>day-sheet'] });
    await openToday();
    expect(summary()).toHaveProp('accessibilityLabel', expect.stringContaining('요가 수업'));
    await press('today.event.summary');
    expect(screen.getByTestId('day-sheet')).toBeTruthy();
  });

  test('분이 바뀌면 다음 일정도 바뀝니다', async () => {
    await openScenario('member', {
      device: KOREAN_DEVICE,
      clock: clockFrom('2026-10-13T09:06'),
    });
    expect(summary()).toHaveProp('accessibilityLabel', expect.stringContaining('팀 주간 회의'));
    await advanceTime(2 * MINUTE);
    expect(summary()).toHaveProp('accessibilityLabel', expect.stringContaining('요가 수업'));
  });

  test('받지 못하면 섹션째 없고 나머지는 그대로입니다', async () => {
    await openToday('member', (request) =>
      pathOfRequest(request) === '/v1/schedules' ? Promise.reject(new OfflineError()) : undefined,
    );
    expect(sectionTitles()).not.toContain(ko.todayEventTitle);
    expect(screen.getByTestId('lucky-row')).toBeTruthy();
  });
});

describe('때가 바뀌면', () => {
  test('자정에 어제 풀이를 감추고 새 날짜로 받습니다', async () => {
    let release: () => void = () => undefined;
    const app = await openScenario('member', (server) => ({
      device: KOREAN_DEVICE,
      clock: clockFrom('2026-10-13T23:59'),
      send: async (request) => {
        if (request.url.endsWith('/v1/daily/2026-10-14')) {
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        }
        return server.send(request);
      },
    }));
    expect(screen.getByTestId('today.fortune.head')).toBeTruthy();
    await advanceTime(MINUTE);
    expect(screen.queryByTestId('today.fortune.head')).toBeNull();
    expect(screen.getByRole('progressbar')).toBeTruthy();

    await act(() => {
      release();
    });
    await settleApp();
    expect(sectionTitles()[0]).toContain('10월 14일');
    expect(app.server.requestsOf('getDaily')).toHaveLength(2);
  });

  test('낮이 시작하면 밤 칩이 전날 밤에서 오늘 밤으로 바뀝니다(D122 ⑦)', async () => {
    await openScenario('member', {
      device: KOREAN_DEVICE,
      clock: clockFrom('2026-10-13T07:29'),
    });
    const night = () => screen.getByRole('button', { name: /^밤의 길한 시간/ });
    expect(night()).toHaveProp('accessibilityLabel', expect.stringContaining('새벽'));
    await advanceTime(MINUTE);
    expect(night()).toHaveProp('accessibilityLabel', '밤의 길한 시간, 오늘 밤 01:30~03:30');
  });
});

/** 용어 하나의 뜻이 없는 사전을 답합니다. */
const glossaryWithout =
  (termId: string): Answer =>
  (request) => {
    if (!pathOfRequest(request).startsWith('/v1/glossary')) return undefined;
    const glossary = glossaryFixture();
    const { [termId]: _, ...meanings } = glossary.meanings;
    return jsonResponse({ ...glossary, meanings });
  };

describe('풀이 시트', () => {
  const pressTerm = () =>
    fireEvent.press(
      within(screen.getByTestId('today.fortune.head')).getByRole('button', { name: /^비겁/ }),
    );
  const withoutMeaning = glossaryWithout('ten_god_group.bigyeop');

  beforeEach(() => {
    measureWidths(40);
  });

  test('문장 안의 용어는 뜻과 오늘 그런 이유를 보이고, 그 위에 근거 시트를 쌓습니다', async () => {
    covers({ exits: ['today>explain-sheet', 'explain-sheet>evidence-sheet'] });
    await openToday();
    await pressTerm();
    await settleApp();
    const sheet = within(screen.getByTestId('explain-sheet'));
    expect(sheet.getByTestId('explain-sheet.term.meaning')).toBeTruthy();
    expect(sheet.getByTestId('explain-sheet.today.reason')).toBeTruthy();
    await fireEvent.press(sheet.getByRole('button', { name: '비겁 근거 보기' }));
    await settleApp();
    expect(screen.getByTestId('evidence-sheet')).toBeTruthy();
    await goBack();
    expect(screen.queryByTestId('evidence-sheet')).toBeNull();
    expect(screen.getByTestId('explain-sheet')).toBeTruthy();
  });

  test('뜻이 없어도 오늘 그런 이유가 있으면 풀이 시트입니다', async () => {
    await openToday('member', withoutMeaning);
    await pressTerm();
    await settleApp();
    expect(screen.getByTestId('explain-sheet.today.reason')).toBeTruthy();
    expect(screen.queryByTestId('explain-sheet.term.meaning')).toBeNull();
  });

  test('뜻도 이유도 없으면 풀이 시트 없이 근거 시트를 엽니다(A130)', async () => {
    const withoutReason = dailyAnswer(({ fortune }) => {
      delete fortune.head.todayReason;
    });
    await openToday('member', (request) => withoutMeaning(request) ?? withoutReason(request));
    await pressTerm();
    await settleApp();
    expect(screen.queryByTestId('explain-sheet')).toBeNull();
    expect(screen.getByTestId('evidence-sheet')).toBeTruthy();
  });
});

describe('사주 기운 시트', () => {
  const openTag = async (name: string) => {
    await fireEvent.press(
      within(screen.getByTestId('today.featured')).getByRole('button', { name }),
    );
    await settleApp();
    return within(screen.getByTestId('tag-sheet'));
  };
  const spokenRows = (sheet: ReturnType<typeof within>) =>
    sheet
      .queryAllByTestId('tag-sentence-label', { includeHiddenElements: true })
      .map((label) => textOf(label));

  test('1순위는 뜻, 보조 문장과 오늘의 질문, 근거가 있습니다(A113)', async () => {
    covers({ exits: ['tag-sheet>evidence-sheet'] });
    await openToday();
    const sheet = await openTag('합');
    expect(sheet.getByRole('header', { name: '합' })).toBeTruthy();
    const meaning = sheet.getByTestId('tag-sheet.tag.meaning');
    expect(within(meaning).getByLabelText(/^서로 다른 기운이 맞물려/)).toBeTruthy();
    expect(spokenRows(sheet)).toEqual([
      ko.tagSheetSentenceKindFortune,
      ko.tagSheetSentenceKindGuide,
    ]);
    expect(sheet.queryByText(ko.tagSheetSentencesEmpty)).toBeNull();
    await fireEvent.press(sheet.getByRole('button', { name: '합 근거 보기' }));
    await settleApp();
    expect(screen.getByTestId('evidence-sheet')).toBeTruthy();
    expect(screen.getByTestId('tag-sheet', { includeHiddenElements: true })).toBeTruthy();
  });

  test('2순위는 근거 없이 빈 안내이고, 사전에 없는 뜻은 그리지 않습니다', async () => {
    covers({ states: ['tag-sheet:empty'] });
    await openToday('member', glossaryWithout('tag.ten_god_rush.bigyeop'));
    const sheet = await openTag('비겁이 많은 날');
    expect(sheet.queryByRole('button', { name: / 근거 보기$/ })).toBeNull();
    expect(sheet.getByText(ko.tagSheetSentencesEmpty)).toBeTruthy();
    expect(spokenRows(sheet)).toEqual([]);
    expect(sheet.queryByTestId('tag-sheet.tag.meaning')).toBeNull();
  });

  test('흉한 신살의 뜻 아래에는 마무리 한 줄이 있습니다(V120)', async () => {
    await openToday(
      'member',
      dailyAnswer(({ tags }) => {
        tags.featured = [{ key: 'gongmang', polarity: 'neutral' }];
      }),
    );
    const sheet = await openTag('공망');
    expect(sheet.getByText(ko.shinsalWeighingNote)).toBeTruthy();
  });

  test('일기 보기는 시트를 닫고 그 태그의 일기 모음을 엽니다', async () => {
    covers({ exits: ['tag-sheet>tag-diary'] });
    await openToday();
    const sheet = await openTag('비겁이 많은 날');
    const label = ko.tagSheetDiaryCta({ tag: '비겁이 많은 날' });
    await fireEvent.press(sheet.getByRole('link', { name: label }));
    await settleApp();
    expect(screen).toHavePathnameWithParams('/tag-diary?tag=ten_god_rush.bigyeop');
    await goBack();
    expect(screen.queryByTestId('tag-sheet')).toBeNull();
  });
});

test.each([
  ['explain-sheet', () => within(screen.getByTestId('today.character.label')).getByRole('button')],
  [
    'tag-sheet',
    () => within(screen.getByTestId('today.featured')).getByRole('button', { name: '합' }),
  ],
  ['share-preview', () => screen.getByTestId('today.share')],
] as const)('%s를 열고 닫으면 오늘 화면입니다', async (sheet, target) => {
  await openToday();
  await fireEvent.press(target());
  await settleApp();
  expect(screen.getByTestId(sheet)).toBeTruthy();
  await goBack();
  expect(screen.queryByTestId(sheet)).toBeNull();
});
