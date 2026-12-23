import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { calendarFixture, glossaryFixture } from '../support/account-data';
import { covers } from '../support/covers';
import { type Answer, isGet, openWithNetwork, writeDiary } from '../support/diary-flow';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { measureBoxes } from '../support/measure-layout';
import { endFlowTest, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const TODAY = '2026-10-13';
const YESTERDAY = '2026-10-12';
const OCTOBER = '/v1/calendar/2026/10';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  // 저장한 일기의 도장 자리까지 스크롤하려면 자리를 재야 합니다.
  measureBoxes({ width: 40 });
});
afterEach(endFlowTest);

const openDay = async (date: string) => {
  await fireEvent.press(within(screen.getByTestId(`day-${date}`)).getByRole('cell'));
  await settleApp();
};

/** 달력에서 `date`의 그날 시트를 엽니다. */
async function openSheet(
  date: string,
  { scenario = 'member', answer }: { scenario?: string; answer?: Answer } = {},
) {
  const app = await openWithNetwork(scenario, answer);
  await fireEvent.press(within(screen.getByTestId('bottom-bar')).getByLabelText('달력'));
  await settleApp();
  await openDay(date);
  return app;
}

const sheet = () => within(screen.getByTestId('day-sheet'));
const names = (testID: string) =>
  within(sheet().getByTestId(testID))
    .getAllByRole('button')
    .map(({ props }) => props.accessibilityLabel as string);
const explained = () => within(screen.getByTestId('explain-sheet'));
const event = (title: string) => sheet().getByLabelText(new RegExp(title));
/** 일기 줄. 쓴 시각으로 읽기 시작합니다. */
const diaryLines = () =>
  sheet()
    .queryAllByRole('button')
    .filter(({ props }) => /^\d\d:\d\d, /.test(props.accessibilityLabel as string));
const writeButton = () => sheet().getByTestId('day-sheet.diary.write-cta');
const dateHeading = (text: RegExp) => sheet().getByLabelText(text);
const goBack = async () => {
  await back.press();
  await settleApp();
};
/** 달 길흉을 놓아줄 때까지 붙잡습니다. */
function holdCalendar() {
  let release: () => void = () => undefined;
  const held = new Promise<null>((resolve) => {
    release = () => {
      resolve(null);
    };
  });
  const answer: Answer = (request) => (isGet(request, OCTOBER) ? held : null) as ReturnType<Answer>;
  return { answer, release: () => act(release) };
}

test('날짜와 음력, 날의 성격을 보이고 일진과 광고는 없습니다', async () => {
  await openSheet(YESTERDAY);
  expect(dateHeading(/^10월 12일 월요일/)).toHaveProp(
    'accessibilityLabel',
    `10월 12일 월요일, ${ko.daySheetDateLunar({ month: 9, day: 2 })}`,
  );
  expect(names('day-sheet.character.label')).toEqual([ko.dayKindGwiinDay]);
  expect(sheet().queryByText(/신일|일진/)).toBeNull();
});

test('날의 성격 태그가 그 뜻 시트를 엽니다. 근거 보기는 없습니다', async () => {
  covers({ exits: ['day-sheet>explain-sheet'] });
  await openSheet(TODAY);
  await fireEvent.press(
    within(sheet().getByTestId('day-sheet.character.label')).getByRole('button'),
  );
  await settleApp();
  expect(explained().getAllByLabelText(ko.dayKindYongsinDay).length).toBeGreaterThan(0);
  expect(explained().queryByLabelText(/근거 보기/)).toBeNull();
});

describe('길흉판정', () => {
  const rows = () => sheet().queryAllByTestId('score-row');
  const expand = () => press('day-sheet.verdict.expand');

  test('접힌 채로 열리고, 펼친 내역의 태그가 그 용어의 뜻 시트를 엽니다(V108)', async () => {
    covers({ exits: ['day-sheet>explain-sheet'] });
    await openSheet(TODAY);
    expect(rows()).toHaveLength(0);
    await expand();
    expect(rows()).toHaveLength(3);
    // 태그의 이름은 용어의 이름이고, 뜻이 이름과 같으면 뜻은 없습니다.
    const tags = rows().map((row) => within(row).getByRole('button'));
    expect(tags.map(({ props }) => props.accessibilityLabel as string)).toEqual([
      expect.stringMatching(/^용신의 날/),
      '지지합',
      expect.stringMatching(/^형/),
    ]);
    await fireEvent.press(within(sheet().getByTestId('verdict-card')).getByLabelText('지지합'));
    await settleApp();
    expect(explained().getAllByLabelText('지지합').length).toBeGreaterThan(0);
  });

  test('내역이 없는 날은 막대와 이름만 보입니다', async () => {
    await openSheet('2026-10-20');
    expect(sheet().getByTestId('verdict-track')).toBeTruthy();
    expect(sheet().queryByTestId('day-sheet.verdict.expand')).toBeNull();
  });

  test('이름을 모르는 내역은 빼고 한 번만 보고합니다(A112)', async () => {
    const glossary = glossaryFixture();
    const { branch_hap: _, ...relation } = glossary.values.relation ?? {};
    const { reporter } = await openSheet(TODAY, {
      answer: (request) =>
        isGet(request, '/v1/glossary')
          ? jsonResponse({ ...glossary, values: { ...glossary.values, relation } })
          : null,
    });
    const gaps = () =>
      reporter.errors.filter((error) => JSON.stringify(error).includes('branch_hap'));
    expect(gaps()).toHaveLength(1);
    await expand();
    expect(rows()).toHaveLength(2);
    expect(gaps()).toHaveLength(1);
  });

  test('사전을 받지 못하면 막대와 이름만 보입니다', async () => {
    await openSheet(TODAY, {
      answer: (request) =>
        isGet(request, '/v1/glossary') ? Promise.reject(new OfflineError()) : null,
    });
    expect(sheet().getByTestId('verdict-track')).toBeTruthy();
    expect(sheet().queryByTestId('day-sheet.verdict.expand')).toBeNull();
  });
});

describe('일정', () => {
  const isSchedules = (request: Request) => isGet(request, '/v1/schedules');

  test('하루 종일이 먼저이고 시각 순서입니다. 누르면 그 일정을 고칩니다', async () => {
    covers({ exits: ['day-sheet>event-edit'] });
    await openSheet(TODAY);
    const labels = ['엄마 생신', '팀 주간 회의', '요가 수업'].map(
      (title) => event(title).props.accessibilityLabel as string,
    );
    const shown = sheet()
      .getAllByRole('button')
      .map(({ props }) => props.accessibilityLabel as string)
      .filter((label) => labels.includes(label));
    expect(shown).toEqual(labels);

    await fireEvent.press(event('팀 주간 회의'));
    await settleApp();
    expect(screen).toHavePathname('/event-edit');
    expect(screen.getByTestId('event-edit.title.hint')).toHaveProp('value', '팀 주간 회의');
  });

  test('고치면 바뀐 제목이, 지우면 없어진 목록이 시트와 달력에 보입니다', async () => {
    await openSheet(TODAY);
    await fireEvent.press(event('팀 주간 회의'));
    await settleApp();
    await fireEvent.changeText(screen.getByTestId('event-edit.title.hint'), '팀 회의');
    await press('event-edit.save.cta');
    expect(event('팀 회의')).toBeTruthy();

    await fireEvent.press(event('팀 회의'));
    await settleApp();
    await press('event-edit.delete.cta');
    await fireEvent.press(screen.getByText(ko.eventEditDeleteConfirmDelete));
    await settleApp();
    expect(sheet().queryByLabelText(/팀 회의/)).toBeNull();
    await goBack();
    expect(within(screen.getByTestId(`day-${TODAY}`)).getByRole('cell')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining(ko.dayCellEventCount({ count: 2 })),
    );
  });

  test('없으면 빈 문장을 보이고, 머리의 더하기가 그날의 새 일정을 엽니다', async () => {
    covers({ states: ['day-sheet:empty'], exits: ['day-sheet>event-edit'] });
    await openSheet('2026-10-14');
    expect(sheet().getByTestId('day-sheet.event.empty')).toHaveTextContent(ko.daySheetEventEmpty);
    await press('day-sheet.event.add');
    expect(screen).toHavePathnameWithParams('/event-edit?date=2026-10-14');
  });

  test('받지 못하면 그 자리에서만 알리고 다시 받습니다', async () => {
    const { network } = await openSheet(TODAY, {
      answer: (request) => (isSchedules(request) ? Promise.reject(new OfflineError()) : null),
    });
    expect(sheet().getByText(ko.errorOffline)).toBeTruthy();
    expect(sheet().queryByText(ko.daySheetEventEmpty)).toBeNull();
    expect(sheet().getByTestId('day-sheet.event.add')).toBeTruthy();
    network.answer = () => null;
    await fireEvent.press(sheet().getByText(ko.actionRetry));
    await settleApp();
    expect(event('팀 주간 회의')).toBeTruthy();
  });
});

describe('일기(D49)', () => {
  test('쓴 일기가 없는 날은 쓰기 버튼만 있고, 쓰고 돌아오면 그 일기가 보입니다', async () => {
    covers({ exits: ['day-sheet>diary-edit'], decisions: ['D49'] });
    await openSheet(TODAY);
    expect(diaryLines()).toHaveLength(0);
    expect(writeButton()).toHaveTextContent(ko.daySheetDiaryWriteCta({ date: '10월 13일' }));
    await press('day-sheet.diary.write-cta');
    expect(screen).toHavePathnameWithParams('/diary-edit?date=2026-10-13');

    await fireEvent.changeText(
      screen.getByTestId('diary-edit.body.placeholder'),
      '시트에서 쓴 일기',
    );
    await press('diary-edit.save.cta');
    await settleApp();
    expect(screen.getByTestId('diary-view')).toBeTruthy();
    await goBack();
    expect(diaryLines()).toHaveLength(1);
    expect(writeButton()).toHaveTextContent(ko.daySheetDiaryWriteCtaWritten({ date: '10월 13일' }));
  });

  test('지난 날의 일기를 누르면 그 일기를 봅니다', async () => {
    covers({ exits: ['day-sheet>diary-view'] });
    await openSheet(YESTERDAY, { scenario: 'diary-written' });
    expect(diaryLines()).toHaveLength(1);
    await fireEvent.press(sheet().getByLabelText(/^\d\d:\d\d, /));
    await settleApp();
    expect(screen).toHavePathnameWithParams('/diary-view?id=7b1c2a54-3d0e-4f6a-9b21-5e8f40c1a001');
  });

  test('여러 편은 쓴 순서대로 보입니다', async () => {
    const app = await openWithNetwork();
    await writeDiary(app.server, { date: YESTERDAY, body: '늦게 쓴 일기' });
    await fireEvent.press(within(screen.getByTestId('bottom-bar')).getByLabelText('달력'));
    await settleApp();
    await openDay(YESTERDAY);
    const labels = diaryLines().map(({ props }) => props.accessibilityLabel as string);
    expect(labels).toEqual([
      expect.stringContaining('오랜만에 연락이 온 친구'),
      expect.stringContaining('늦게 쓴 일기'),
    ]);
  });

  test('다 채운 날은 더 쓸 수 없습니다(D83 ②)', async () => {
    await openSheet(TODAY, { scenario: 'diary-day-full' });
    expect(diaryLines()).toHaveLength(10);
    expect(writeButton()).toHaveTextContent(ko.daySheetDiaryWriteCtaFull);
    expect(writeButton()).toBeDisabled();
  });

  test('앞날은 일기 구역이 없고 묻지도 않습니다', async () => {
    const asked: string[] = [];
    await openSheet('2026-10-20', {
      answer: (request) => {
        if (isGet(request, '/v1/diaries')) asked.push(new URL(request.url).search);
        return null;
      },
    });
    expect(sheet().queryByTestId('day-sheet.diary.open')).toBeNull();
    expect(sheet().queryByTestId('day-sheet.diary.write-cta')).toBeNull();
    expect(asked.filter((query) => query.includes('from=2026-10-20'))).toEqual([]);
  });

  test('받는 동안 버튼 자리에 뼈만 둡니다', async () => {
    let release: () => void = () => undefined;
    const held = new Promise<null>((resolve) => {
      release = () => {
        resolve(null);
      };
    });
    await openSheet(TODAY, {
      answer: (request) =>
        (new URL(request.url).search.includes(`from=${TODAY}`) && isGet(request, '/v1/diaries')
          ? held
          : null) as ReturnType<Answer>,
    });
    expect(sheet().getByTestId('day-sheet.diary.open')).toBeTruthy();
    expect(sheet().queryByTestId('day-sheet.diary.write-cta')).toBeNull();
    await act(release);
    await settleApp();
    expect(writeButton()).toBeTruthy();
  });
});

describe('달 길흉을', () => {
  const hidden = { includeHiddenElements: true };

  test('기다리는 동안 날짜와 구역 제목은 바로, 나머지는 뼈로 보입니다', async () => {
    covers({ states: ['day-sheet:loading'] });
    const { answer, release } = holdCalendar();
    await openWithNetwork('member', answer);
    await press('today.event.summary');
    expect(sheet().getByRole('progressbar')).toBeTruthy();
    for (const text of [
      '10월 13일 화요일',
      ko.daySheetVerdictTitle,
      ko.todayEventTitle,
      ko.daySheetDiaryOpen,
    ]) {
      expect(sheet().getByText(text, hidden)).toBeTruthy();
    }
    expect(sheet().queryByTestId('day-sheet.character.label')).toBeNull();
    await release();
    await settleApp();
    expect(sheet().queryByRole('progressbar')).toBeNull();
    expect(names('day-sheet.character.label')).toEqual([ko.dayKindYongsinDay]);
  });

  test('받지 못하면 오류를 보이고, 다시 시도하면 내용이 보입니다', async () => {
    covers({ states: ['day-sheet:error'] });
    const { network } = await openSheet(TODAY, { scenario: 'calendar-error' });
    expect(sheet().queryByTestId('day-sheet.character.label')).toBeNull();
    network.answer = (request) =>
      pathOfRequest(request) === OCTOBER ? jsonResponse(calendarFixture('2026-10')) : null;
    await fireEvent.press(sheet().getByText(ko.actionRetry));
    await settleApp();
    expect(names('day-sheet.character.label')).toEqual([ko.dayKindYongsinDay]);
  });
});
