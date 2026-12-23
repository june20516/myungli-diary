import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { chartFixture, glossaryFixture } from '../support/account-data';
import { expectAppBarTitle } from '../support/app-bar-title';
import { inside, openEvidenceFromExplain, pressTerm } from '../support/chart-flow';
import { covers } from '../support/covers';
import { skipTime } from '../support/design-harness';
import { type Answer, isGet, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { measureWidths } from '../support/measure-layout';
import { endFlowTest, KOREAN_DEVICE, openPath, prepareFlowTest } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import type { components } from '@/core/api/gen/schema';
import { luckChartPath } from '@/core/ia/dated-path';
import { pathOf } from '@/core/ia/ia';
import { messagesByLanguage } from '@/core/l10n/messages';
import { GRANT_INTERVAL_MS } from '@/features/depth/application/evidence-unlock';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];

const { ko } = messagesByLanguage;
const CHART = '/v1/chart';
const HIDDEN = { includeHiddenElements: true };

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  measureWidths(40);
});
afterEach(endFlowTest);

async function openChart({
  scenario,
  answer,
  tab,
}: { scenario?: string; answer?: Answer; tab?: 'luck' } = {}) {
  const app = await openWithNetwork(scenario, answer);
  await openPath(tab === 'luck' ? luckChartPath() : pathOf('saju-chart'));
  await settleApp();
  return app;
}

const chart = () => inside('saju-chart');
const explain = () => inside('explain-sheet');
const evidence = () => inside('evidence-sheet');
const isOpen = (id: string) => screen.queryByTestId(id) !== null;
const goBack = async () => {
  await back.press();
  await settleApp();
};
const openLuckTab = async () => {
  await fireEvent.press(chart().getByRole('radio', { name: ko.sajuChartTabLuck }));
  await settleApp();
};
const openLockedBasis = async () => {
  await fireEvent.press(chart().getByRole('link', { name: ko.sajuChartYongsinOpen }));
  await settleApp();
};
const textOf = ({ segments }: Schemas['RenderedText']) =>
  segments.map((segment) => segment.text).join('');
/** 근거 시트의 "내 사주에서는" 문장이 `text`인지 봅니다. */
const expectPersonal = (text: string | RegExp) => {
  expect(
    within(evidence().getByTestId('evidence-sheet.personal.body')).getByLabelText(text),
  ).toBeTruthy();
};

/** 나의 사주를 고쳐 답합니다. */
const chartWith = (scenario: string, change: (chart: Schemas['Chart']) => void): Answer => {
  const changed = chartFixture(scenario);
  change(changed);
  return (request) => (isGet(request, CHART) ? jsonResponse(changed) : null);
};
/** 이름과 뜻 사전을 고쳐 답합니다. */
const glossaryWith = (change: (glossary: Schemas['Glossary']) => void): Answer => {
  const changed = glossaryFixture();
  change(changed);
  return (request) =>
    pathOfRequest(request).startsWith('/v1/glossary') ? jsonResponse(changed) : null;
};

describe('원국 탭', () => {
  test('호칭과 출생 정보, 원국표, 오행 분포, 잠긴 용신 판정 근거를 보입니다', async () => {
    covers({ decisions: ['D16', 'D18'] });
    await openChart();
    expectAppBarTitle('saju-chart', ko.sajuChartBarTitle);
    expect(chart().getByText(ko.sajuChartHeadTitle({ nickname: '하늘' }))).toBeTruthy();
    expect(chart().getByLabelText(/^양력.*미시.*여성/)).toBeTruthy();
    expect(chart().getByRole('radio', { name: ko.sajuChartTabNatal })).toBeChecked();
    expect(chart().getByLabelText(/^연주, 庚 경, 금, 비견/)).toBeTruthy();
    expect(chart().getByLabelText(/^목 0\.6, 화 3\.3/)).toBeTruthy();
    expect(chart().getByText(ko.sajuChartPillarsDesc)).toBeTruthy();
    expect(
      chart().getByLabelText(
        `${ko.sajuChartYongsinTitle}, 태어난 계절의 온도를, ${ko.evidenceSheetA11yLocked}`,
      ),
    ).toBeTruthy();
    expect(chart().getByRole('link', { name: ko.sajuChartYongsinOpen })).toBeTruthy();
    expect(chart().queryByText(/신강/)).toBeNull();
    expect(chart().queryByTestId('band-header')).toBeNull();
  });

  test('미리보기가 없는 응답이면 잠긴 줄에 앞부분이 없습니다', async () => {
    await openChart({
      answer: chartWith('member', ({ yongsin }) => {
        delete yongsin.basisPreview;
      }),
    });
    expect(
      chart().getByLabelText(`${ko.sajuChartYongsinTitle}, ${ko.evidenceSheetA11yLocked}`),
    ).toBeTruthy();
  });

  test('일간은 천간이 아니라 "일간"을 풀이하고, 근거는 일간의 개인 해석입니다(F-019)', async () => {
    covers({ exits: ['saju-chart>explain-sheet'] });
    await openChart({ scenario: 'evidence-unlocked' });
    await pressTerm(chart(), ko.sajuPillarDayMaster);
    expect(explain().getAllByText('일간').length).toBeGreaterThan(0);
    await openEvidenceFromExplain();
    expectPersonal(/이 일간 자리는/);
    expect(evidence().queryByText(ko.evidenceSheetSectionBasis)).toBeNull();
    expect(evidence().queryByText(ko.evidenceSheetSectionSource)).toBeNull();
  });

  test('잠긴 칸의 근거 시트는 "내 사주에서는" 한 구역만 잠깁니다', async () => {
    await openChart();
    await pressTerm(chart(), '비견');
    await openEvidenceFromExplain();
    expect(evidence().getAllByTestId('evidence-sheet.a11y.locked')).toHaveLength(1);
    expect(
      evidence().getByLabelText(
        `${ko.evidenceSheetSectionPersonal}, ${ko.evidenceSheetA11yLocked}`,
      ),
    ).toBeTruthy();
  });

  test('열렸는데 그 자리의 해석이 없으면 빈 안내입니다', async () => {
    await openChart({
      scenario: 'evidence-unlocked',
      answer: chartWith('evidence-unlocked', (value) => {
        delete value.personalReadings;
      }),
    });
    await pressTerm(chart(), '비견');
    await openEvidenceFromExplain();
    expect(evidence().getByText(ko.evidenceSheetPersonalEmpty)).toBeTruthy();
  });
});

describe('용신 판정 근거', () => {
  test('잠겼으면 "열기"가 잠긴 근거 시트를 엽니다. 원전 구역은 없습니다(A129)', async () => {
    covers({ exits: ['saju-chart>evidence-sheet'], decisions: ['D60'] });
    await openChart();
    await openLockedBasis();
    expect(evidence().getAllByTestId('evidence-sheet.a11y.locked')).toHaveLength(1);
    expect(evidence().getByLabelText(/태어난 계절의 온도를/)).toBeTruthy();
    expect(evidence().queryByText(ko.evidenceSheetSectionSource)).toBeNull();
  });

  test('열린 문장 속 용어의 풀이에는 근거 보기가 없습니다', async () => {
    await openChart({ scenario: 'evidence-unlocked' });
    const terms = within(chart().getByTestId('saju-chart.yongsin.basis')).getAllByRole('button');
    await fireEvent.press(terms[0] as never);
    await settleApp();
    expect(explain().queryByRole('button', { name: / 근거 보기$/ })).toBeNull();
  });

  test('광고로 풀면 시트와 사주 표의 문장이 열립니다', async () => {
    await openChart({ scenario: 'reward-unlock' });
    await openLockedBasis();
    await fireEvent.press(evidence().getByText(ko.evidenceSheetLockCta));
    await skipTime(GRANT_INTERVAL_MS * 4);
    await settleApp();
    expect(evidence().getByText(ko.evidenceSheetSectionBasis)).toBeTruthy();
    expect(evidence().getByLabelText(/정했어요/)).toBeTruthy();
    await goBack();
    expect(chart().getByLabelText(/정했어요/)).toBeTruthy();
    expect(chart().queryByText(ko.sajuChartYongsinOpen)).toBeNull();
  });

  test('열렸는데 문장이 없으면 빈 시트를 남기지 않고 닫습니다', async () => {
    await openChart({
      scenario: 'reward-unlock',
      answer: async (request, server) => {
        const response = await server.send(request);
        if (!isGet(request, CHART)) return response;
        const body = (await response.json()) as Schemas['Chart'];
        delete body.yongsin.basis;
        return jsonResponse(body);
      },
    });
    await openLockedBasis();
    await fireEvent.press(evidence().getByText(ko.evidenceSheetLockCta));
    await skipTime(GRANT_INTERVAL_MS * 4);
    await settleApp();
    expect(isOpen('evidence-sheet')).toBe(false);
    expect(chart().queryByText(ko.sajuChartYongsinTitle)).toBeNull();
  });

  test('권한이 끝나면 다시 받아 잠급니다(D132)', async () => {
    const offset = Date.parse('2026-10-13T13:00:00+09:00') - Date.now();
    let received = 0;
    await openScenario('evidence-unlocked', (server) => ({
      device: KOREAN_DEVICE,
      clock: { now: () => new Date(Date.now() + offset), advances: true },
      send: (request) => {
        if (!isGet(request, CHART)) return server.send(request);
        received += 1;
        return Promise.resolve(
          jsonResponse(chartFixture(received === 1 ? 'evidence-unlocked' : 'member')),
        );
      },
    }));
    await openPath(pathOf('saju-chart'));
    await settleApp();
    expect(chart().queryByText(ko.sajuChartYongsinOpen)).toBeNull();
    await skipTime(60 * 60_000);
    await settleApp();
    expect(received).toBe(2);
    expect(chart().getByRole('link', { name: ko.sajuChartYongsinOpen })).toBeTruthy();
  });
});

describe('만세력과 대운 탭', () => {
  test('만세력, 지금 대운, 올해 세운을 보이고, 다시 열면 원국부터입니다(A57)', async () => {
    await openChart();
    await openLuckTab();
    expect(chart().getByLabelText('내 일간 庚(경금) 기준')).toBeTruthy();
    const [daeun, seun] = chart().getAllByTestId('luck-row');
    expect(within(daeun as never).getByText('34', HIDDEN)).toBeTruthy();
    expect(within(daeun as never).getAllByText(ko.daeunTagNow, HIDDEN)).toBeTruthy();
    expect(within(seun as never).getByText('2032', HIDDEN)).toBeTruthy();
    expect(within(seun as never).getAllByText(ko.seunTagThisYear, HIDDEN)).toBeTruthy();
    await goBack();
    await openPath(pathOf('saju-chart'));
    await settleApp();
    expect(chart().getByRole('radio', { name: ko.sajuChartTabNatal })).toBeChecked();
  });

  test('띠 이름을 누르면 설명하고, 12운성에만 내 자리의 띠가 붙습니다(V91)', async () => {
    await openChart({ tab: 'luck' });
    await pressTerm(chart(), ko.manseRowTwelveStages);
    expect(explain().getByLabelText(ko.sajuChartUnseongDesc)).toBeTruthy();
    expect(explain().getByRole('image')).toBeTruthy();
    await goBack();
    await pressTerm(chart(), ko.manseRowHiddenStems);
    expect(explain().getByLabelText(ko.sajuChartJijangganDesc)).toBeTruthy();
    expect(explain().queryByRole('image')).toBeNull();
  });

  test('신살 칸은 걸친 기둥마다 순서대로 쌓이고, 모두 그 자리의 개인 해석으로 이어집니다', async () => {
    covers({ decisions: ['D124'] });
    await openChart({ scenario: 'evidence-unlocked', tab: 'luck' });
    const readings = chartFixture('evidence-unlocked').personalReadings ?? [];
    // 시주, 일주, 월주, 연주 순서입니다. 월덕귀인은 일주와 연주에 있습니다.
    const cells = [
      { name: '천을귀인', shinsal: 'cheoneul_gwiin', position: 'hour_branch' },
      { name: '월덕귀인', shinsal: 'woldeok', position: 'day_stem' },
      { name: '괴강', shinsal: 'goegang', position: 'day_branch' },
      { name: '과숙', shinsal: 'gwasuk', position: 'day_branch' },
      { name: '월덕귀인', shinsal: 'woldeok', position: 'year_stem', index: 1 },
    ];
    for (const { name, shinsal, position, index } of cells) {
      const reading = readings.find(
        (item) => item.shinsal === shinsal && item.position === position,
      );
      if (!reading) throw new Error(`${name}의 해석이 fixture에 없습니다.`);
      await pressTerm(chart(), name, index);
      const isWeighed = explain().queryByText(ko.shinsalWeighingNote) !== null;
      expect([name, isWeighed]).toEqual([name, ['괴강', '과숙'].includes(name)]);
      await openEvidenceFromExplain();
      expectPersonal(textOf(reading.text));
      expect(evidence().queryByText(ko.shinsalWeighingNote)).toBeNull();
      await goBack();
      await goBack();
    }
  }, 20_000);

  test('뜻이 사전에 없는 칸은 근거 시트를 바로 엽니다(A130)', async () => {
    await openChart({
      tab: 'luck',
      answer: glossaryWith(({ meanings }) => {
        for (const id of Object.keys(meanings)) {
          if (id.startsWith('ten_god.')) Reflect.deleteProperty(meanings, id);
        }
      }),
    });
    await pressTerm(chart(), '정인');
    expect([isOpen('explain-sheet'), isOpen('evidence-sheet')]).toEqual([false, true]);
  });
});

test('태어난 시간을 모르면 안내하고 시주를 비웁니다', async () => {
  covers({ states: ['saju-chart:time-unknown'] });
  await openChart({ scenario: 'member-time-unknown' });
  expect(chart().getByTestId('saju-chart.time-unknown.notice')).toBeTruthy();
  expect(chart().getByLabelText(new RegExp(ko.timeUnknownLabel))).toBeTruthy();
  expect(chart().queryByLabelText(/^시주, ./)).toBeNull();
  await openLuckTab();
  expect(chart().getByTestId('saju-chart.time-unknown.notice')).toBeTruthy();
});

test('받는 동안 고른 탭의 뼈를 보입니다', async () => {
  covers({ states: ['saju-chart:loading'] });
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await openChart({
    answer: (request, server) =>
      isGet(request, CHART) ? held.then(() => server.send(request)) : null,
  });
  expect(chart().getByTestId('screen-state.loading')).toBeTruthy();
  expect(chart().getByText(ko.sajuChartPillarsTitle)).toBeTruthy();
  await openLuckTab();
  expect(chart().getByText(ko.sajuChartDaeunTitle)).toBeTruthy();
  release();
  await settleApp();
  expect(chart().queryByTestId('screen-state.loading')).toBeNull();
});

test('받지 못하면 머리는 두고 오류를 보이며, 다시 받습니다', async () => {
  covers({ states: ['saju-chart:error'] });
  const { network } = await openChart({
    answer: (request) =>
      isGet(request, CHART) ? problemResponse(503, 'service-unavailable') : null,
  });
  expect(chart().getByTestId('screen-state.error')).toBeTruthy();
  expect(chart().getByTestId('saju-chart.head.title')).toBeTruthy();
  network.answer = () => null;
  await fireEvent.press(chart().getByText(ko.actionRetry));
  await settleApp();
  expect(chart().getByLabelText(/^일주/)).toBeTruthy();
});

test('해가 바뀌면 새 해로 다시 받아 올해 세운을 옮깁니다', async () => {
  const offset = Date.parse('2026-12-31T23:59:00+09:00') - Date.now();
  const years: (string | null)[] = [];
  await openScenario('member', (server) => ({
    device: KOREAN_DEVICE,
    clock: { now: () => new Date(Date.now() + offset), advances: true },
    send: (request) => {
      if (isGet(request, CHART)) years.push(new URL(request.url).search);
      return server.send(request);
    },
  }));
  await openPath(luckChartPath());
  await settleApp();
  const before = years.length;
  await act(() => skipTime(2 * 60_000));
  await settleApp();
  expect(years).toHaveLength(before + 1);
  const seun = within(chart().getAllByTestId('luck-row')[1] as never);
  expect(seun.getByLabelText(new RegExp(`${ko.seunTagThisYear}.*2027|2027.*`))).toBeTruthy();
});
