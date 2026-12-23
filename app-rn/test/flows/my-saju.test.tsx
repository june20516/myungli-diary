import { fireEvent, screen, within } from 'expo-router/testing-library';

import { chartFixture } from '../support/account-data';
import { expectAppBarTitle } from '../support/app-bar-title';
import { inside, openMySajuTab, pressTerm } from '../support/chart-flow';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, problemResponse } from '../support/fake-server';
import { measureWidths } from '../support/measure-layout';
import { endFlowTest, prepareFlowTest } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];

const { ko } = messagesByLanguage;
const CHART = '/v1/chart';
const STATS = '/v1/diary-stats';
const HIDDEN = { includeHiddenElements: true };

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  measureWidths(40);
});
afterEach(endFlowTest);

async function openMySaju({ scenario, answer }: { scenario?: string; answer?: Answer } = {}) {
  const app = await openWithNetwork(scenario, answer);
  await openMySajuTab();
  return app;
}

const me = () => inside('my-saju');
const explain = () => inside('explain-sheet');
const unavailable = () => problemResponse(503, 'service-unavailable');
const chartWith = (change: (chart: Schemas['Chart']) => void): Answer => {
  const chart = chartFixture();
  change(chart);
  return (request) => (isGet(request, CHART) ? jsonResponse(chart) : null);
};
const stats = (topTags: Schemas['DiaryStats']['topTags']) =>
  jsonResponse({ entryCount: 3, dayKinds: [], topTags } satisfies Schemas['DiaryStats']);

test('원국 카드와 다섯 섹션을 순서대로 보입니다', async () => {
  covers({ decisions: ['D16'] });
  await openMySaju();
  expectAppBarTitle('my-saju', ko.mySajuBarTitle);
  const titles = me()
    .getAllByTestId(/^my-saju\.(chart|ilgan|yongsin|flow|record)\.title$/)
    .map(({ props }) => props.testID as string);
  expect(titles).toEqual(
    ['chart', 'ilgan', 'yongsin', 'flow', 'record'].map((name) => `my-saju.${name}.title`),
  );
  // 스크린리더는 일주를 한자와 독음, 오행, 일간 순서로 읽습니다(A133, W72).
  expect(me().getByLabelText(/^일주, 庚 경, 금, 일간, 辰 진, 토/)).toBeTruthy();
  expect(me().getByLabelText(/^목 0\.6, 화 3\.3/)).toBeTruthy();
  expect(me().queryByRole('button', { name: / 근거 보기$/ })).toBeNull();
});

test('일간과 용신의 문장을 보입니다', async () => {
  await openMySaju();
  for (const slot of ['my-saju.ilgan.head', 'my-saju.ilgan.body', 'my-saju.yongsin.body']) {
    expect(me().getByTestId(slot)).toBeTruthy();
  }
});

test('문장이 없는 응답이면 문장 자리만 빠집니다', async () => {
  await openMySaju({
    answer: chartWith((chart) => {
      delete chart.ilganHead;
      delete chart.ilganBody;
      delete chart.yongsinSummary;
    }),
  });
  for (const slot of ['my-saju.ilgan.head', 'my-saju.ilgan.body', 'my-saju.yongsin.body']) {
    expect(me().queryByTestId(slot)).toBeNull();
  }
  expect(me().getByText(ko.mySajuIlganTitle)).toBeTruthy();
  expect(me().getByText('검정')).toBeTruthy();
});

test('용신의 오행과 행운 색을 누르면 뜻을 풀이합니다', async () => {
  covers({ exits: ['my-saju>explain-sheet'] });
  await openMySaju();
  await pressTerm(me(), '수');
  expect(explain().getByTestId('explain-sheet.term.meaning')).toBeTruthy();
  await back.press();
  await settleApp();
  await fireEvent.press(me().getByRole('button', { name: /검정/ }));
  await settleApp();
  expect(explain().getAllByText(ko.todayLuckyColorName).length).toBeGreaterThan(0);
});

test('지금 대운과 올해 세운을 한국식 나이와 연도로 보이고, 칩은 따로 읽습니다', async () => {
  await openMySaju();
  expect(me().getByText('34~43세 2023~2032년', HIDDEN)).toBeTruthy();
  expect(me().getByText('2026년 37세', HIDDEN)).toBeTruthy();
  const daeun = me().getByLabelText(new RegExp(`^${ko.daeunTagNow}, 34~43세`));
  expect(daeun.props.accessibilityLabel).not.toContain(ko.sajuChartDaeunTitle);
  await pressTerm(me(), ko.sajuChartDaeunTitle);
  expect(explain().getByLabelText(ko.sajuChartDaeunDesc)).toBeTruthy();
});

test('대운이 없으면 대운 줄이 빠지고 세운은 연도만 보입니다', async () => {
  await openMySaju({
    answer: chartWith((chart) => {
      chart.daeun.periods = [];
    }),
  });
  expect(me().queryByText(ko.daeunTagNow, HIDDEN)).toBeNull();
  expect(me().getByText('2026년', HIDDEN)).toBeTruthy();
});

test('"사주 표"는 원국 탭, "대운 전체"는 만세력과 대운 탭으로 엽니다(A117)', async () => {
  covers({ exits: ['my-saju>saju-chart'] });
  await openMySaju();
  await fireEvent.press(me().getByLabelText(ko.mySajuFlowLink));
  await settleApp();
  expect(screen).toHavePathnameWithParams('/saju-chart?tab=luck');
  expect(inside('saju-chart').getByRole('radio', { name: ko.sajuChartTabLuck })).toBeChecked();
});

test('톱니는 설정을 엽니다', async () => {
  covers({ exits: ['my-saju>settings'] });
  await openMySaju();
  await fireEvent.press(me().getByLabelText(ko.settingsBarTitle));
  await settleApp();
  expect(screen.getByTestId('settings')).toBeTruthy();
});

test('태어난 시간을 모르면 안내합니다', async () => {
  covers({ states: ['my-saju:time-unknown'] });
  await openMySaju({ scenario: 'member-time-unknown' });
  const notice = chartFixture('member-time-unknown').notices.find(
    ({ code }) => code === 'time_unknown',
  );
  const text = notice?.text.segments.map((segment) => segment.text).join('') ?? '';
  expect(text).not.toBe('');
  expect(me().getByText(text)).toBeTruthy();
});

test('받는 동안 뼈를 보입니다', async () => {
  covers({ states: ['my-saju:loading'] });
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await openMySaju({
    answer: (request, server) =>
      isGet(request, CHART) ? held.then(() => server.send(request)) : null,
  });
  expect(me().getByTestId('screen-state.loading')).toBeTruthy();
  expect(me().getByText(ko.mySajuChartTitle)).toBeTruthy();
  release();
  await settleApp();
  expect(me().queryByTestId('screen-state.loading')).toBeNull();
});

test('받지 못하면 오류를 보이고 다시 받습니다', async () => {
  covers({ states: ['my-saju:error'] });
  const { network } = await openMySaju({
    answer: (request) => (isGet(request, CHART) ? unavailable() : null),
  });
  expect(me().getByTestId('screen-state.error')).toBeTruthy();
  network.answer = () => null;
  await fireEvent.press(me().getByText(ko.actionRetry));
  await settleApp();
  expect(me().getByLabelText(/^일주/)).toBeTruthy();
});

describe('일기 회고', () => {
  test('태그를 누르면 뜻을 풀이하고, 그 태그의 일기로 이어집니다(A119)', async () => {
    const { network } = await openMySaju({
      answer: (request) =>
        isGet(request, STATS)
          ? stats([{ tag: { key: 'cheoneul_gwiin', polarity: 'good' }, days: 1 }])
          : null,
    });
    expect(network.countOf(STATS)).toBe(1);
    await fireEvent.press(me().getByRole('button', { name: /천을귀인/ }));
    await settleApp();
    // 흉한 신살이 아니면 마무리 한 줄이 없습니다(V120).
    expect(explain().queryByText(ko.shinsalWeighingNote)).toBeNull();
    await fireEvent.press(
      explain().getByLabelText(new RegExp(ko.explainSheetTagDiaryLink({ tag: '천을귀인' }))),
    );
    await settleApp();
    expect(screen.getByTestId('tag-diary')).toBeTruthy();
  });

  test('흉한 신살의 뜻에는 마무리 한 줄이 붙습니다', async () => {
    covers({ decisions: ['D124'] });
    await openMySaju({
      answer: (request) =>
        isGet(request, STATS)
          ? stats([{ tag: { key: 'wonjin', polarity: 'bad' }, days: 1 }])
          : null,
    });
    await fireEvent.press(me().getByRole('button', { name: /원진/ }));
    await settleApp();
    expect(explain().getByText(ko.shinsalWeighingNote)).toBeTruthy();
  });

  test('받지 못하면 그 자리에만 오류를 보이고 회고만 다시 받습니다', async () => {
    const { network } = await openMySaju({
      answer: (request) => (isGet(request, STATS) ? unavailable() : null),
    });
    const error = within(me().getByTestId('my-saju.record-error'));
    expect(me().getByLabelText(/^일주/)).toBeTruthy();
    const [charts, records] = [network.countOf(CHART), network.countOf(STATS)];

    // 곧바로 실패해도 누른 것이 보이게 잠시 뼈를 둡니다(A126 ①).
    await fireEvent.press(error.getByText(ko.actionRetry));
    await advanceTime(50);
    expect(me().queryByTestId('my-saju.record-error')).toBeNull();
    expect(me().getAllByTestId('skeleton-bone', HIDDEN).length).toBeGreaterThan(0);
    await settleApp();

    network.answer = () => null;
    await fireEvent.press(
      within(me().getByTestId('my-saju.record-error')).getByText(ko.actionRetry),
    );
    await settleApp();
    expect(me().queryByTestId('my-saju.record-error')).toBeNull();
    expect([network.countOf(CHART), network.countOf(STATS)]).toEqual([charts, records + 2]);
  });

  test('사전에 없는 태그는 그리지 않고 한 번만 보고합니다(A112)', async () => {
    const { reporter } = await openMySaju({
      answer: (request) =>
        isGet(request, STATS)
          ? stats([{ tag: { key: 'no_such_tag', polarity: 'good' }, days: 1 }])
          : null,
    });
    const gaps = reporter.errors.filter(({ code }) => code === 'tag.no_such_tag');
    expect(gaps).toHaveLength(1);
  });
});
