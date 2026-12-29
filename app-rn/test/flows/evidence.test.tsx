import { act, fireEvent, screen, within } from 'expo-router/testing-library';

import { dailyFixture } from '../support/account-data';
import { covers } from '../support/covers';
import { advanceTime, skipTime } from '../support/design-harness';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { measureWidths } from '../support/measure-layout';
import { endFlowTest, KOREAN_DEVICE, prepareFlowTest } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import type { components } from '@/core/api/gen/schema';
import { messagesByLanguage } from '@/core/l10n/messages';
import { GRANT_INTERVAL_MS, GRANT_TIMEOUT_MS } from '@/features/depth/application/evidence-unlock';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];
type Answer = (request: Request) => Response | undefined | Promise<Response | undefined>;

const { ko } = messagesByLanguage;
const HIDDEN = { includeHiddenElements: true };
const HOUR = 60 * 60 * 1000;
/** 광고 한 편으로 연 권한. 시나리오의 정오부터 2시간 뒤까지입니다(D132). Jest의 기기는 24시간제입니다. */
const REWARD_TAG = ko.evidenceSheetUnlockUntilTime({ time: '14:00' });

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
  measureWidths(40);
});
afterEach(endFlowTest);

const openToday = (scenario: string, answer: Answer = () => undefined, clock?: { now(): Date }) =>
  openScenario(scenario, (server) => ({
    device: KOREAN_DEVICE,
    ...(clock && { clock: { ...clock, advances: true } }),
    send: async (request) => (await answer(request)) ?? server.send(request),
  }));

/** 총운 문장(기본은 헤드라인) 끝의 근거를 엽니다. */
async function openEvidence(
  slot: 'today.fortune.head' | 'today.fortune.support' = 'today.fortune.head',
) {
  const link = within(screen.getByTestId(slot)).getByRole('button', { name: / 근거 보기$/ });
  await fireEvent.press(link);
  await settleApp();
}

const sheet = () => within(screen.getByTestId('evidence-sheet'));
const watchAd = () => fireEvent.press(sheet().getByText(ko.evidenceSheetLockCta));
const lockedSections = () => sheet().queryAllByTestId('evidence-sheet.a11y.locked');
const goBack = async () => {
  await back.press();
  await settleApp();
};
const isDaily = (request: Request) =>
  request.method === 'GET' && pathOfRequest(request).startsWith('/v1/daily/');

const text = (value: string) => ({ segments: [{ text: value }] });
const threeEvidence: Schemas['Evidence'][] = [
  { ruleId: 'a', sourceRef: 'x', basis: text('첫째 근거'), source: text('첫째 원전') },
  { ruleId: 'b', sourceRef: 'y' },
  { ruleId: 'c', sourceRef: 'x', basis: text('셋째 근거') },
];

/** 헤드라인의 근거와 열람 상태를 바꾼 그날 응답. */
function dailyWith(evidenceAccess: Schemas['EvidenceAccess'], evidence = threeEvidence) {
  const daily = dailyFixture();
  daily.evidenceAccess = evidenceAccess;
  daily.fortune.head.evidence = evidence;
  return daily;
}

describe('잠긴 근거', () => {
  test('구역은 가리고, 대상 문장과 태그는 보입니다', async () => {
    await openToday('member');
    await openEvidence();
    expect(sheet().getByRole('header', { name: ko.evidenceSheetTitle })).toBeTruthy();
    expect(lockedSections()).toHaveLength(2);
    expect(sheet().getByTestId('evidence-sheet.lock.reward')).toBeTruthy();
    const tags = within(sheet().getByTestId('evidence-sheet.target.tags'));
    expect(tags.getByLabelText(ko.dayKindYongsinDay)).toBeTruthy();
    expect(tags.getByLabelText('비겁')).toBeTruthy();
    expect(tags.queryByRole('button')).toBeNull();
    expect(sheet().getByTestId('evidence-sheet.target.body')).toHaveTextContent(
      '비겁이 들어오니, 미뤄 둔 일을 친구와 해 보세요.',
    );
  });

  test('보조 문장에서 열면 그 문장과 1순위 태그입니다', async () => {
    await openToday('member');
    await openEvidence('today.fortune.support');
    const tags = within(sheet().getByTestId('evidence-sheet.target.tags'));
    expect(tags.getByLabelText('합')).toBeTruthy();
    expect(sheet().getByTestId('evidence-sheet.target.body')).toHaveTextContent(
      '이야기나 약속이 잘 맞아떨어지는 날이에요.',
    );
  });

  test('잠긴 응답에 문장이 잘못 실려 와도 그리지 않습니다(D60)', async () => {
    await openToday('member', (request) =>
      isDaily(request) ? jsonResponse(dailyWith('locked')) : undefined,
    );
    await openEvidence();
    expect(lockedSections()).toHaveLength(2);
    expect(screen.queryByLabelText('첫째 근거', HIDDEN)).toBeNull();
    expect(screen.queryByLabelText('첫째 원전', HIDDEN)).toBeNull();
  });

  test('볼 광고가 없으면 알리고 버튼을 끕니다', async () => {
    await openToday('reward-unavailable');
    await openEvidence();
    expect(sheet().getByText(ko.evidenceSheetLockUnavailable)).toBeTruthy();
    expect(sheet().getByRole('button', { name: ko.evidenceSheetLockCta })).toBeDisabled();
  });

  test('광고 제거권은 시트 위에 열리고, 돌아오면 보던 시트입니다', async () => {
    covers({ exits: ['evidence-sheet>ad-free'] });
    await openToday('member');
    await openEvidence();
    await fireEvent.press(sheet().getByRole('link', { name: ko.evidenceSheetLockPass }));
    await settleApp();
    expect(screen.getByTestId('ad-free')).toBeTruthy();
    await goBack();
    expect(screen.queryByTestId('ad-free')).toBeNull();
    expect(screen.getByTestId('evidence-sheet')).toBeTruthy();
  });
});

describe('광고를 보면', () => {
  test('확인하고, 다시 받는 동안 뼈를 보이다가, 끝 시각과 함께 엽니다', async () => {
    covers({ states: ['evidence-sheet:loading'], exits: ['evidence-sheet>system-rewarded-ad'] });
    let release: (() => void) | undefined;
    let isHeld = false;
    await openToday('reward-unlock', async (request) => {
      if (isHeld && isDaily(request)) await new Promise<void>((resolve) => (release = resolve));
      return undefined;
    });
    await openEvidence();
    expect(screen.queryByTestId('evidence-icon-unlocked', HIDDEN)).toBeNull();
    isHeld = true;
    await watchAd();
    await advanceTime(100);
    expect(sheet().getByRole('button', { name: ko.evidenceSheetA11yChecking })).toBeDisabled();
    expect(lockedSections()).toHaveLength(2);

    await advanceTime(GRANT_INTERVAL_MS * 2);
    expect(sheet().getAllByTestId('evidence-sheet.section.skeleton', HIDDEN)).toHaveLength(2);
    expect(lockedSections()).toHaveLength(0);

    isHeld = false;
    await act(() => release?.());
    await settleApp();
    expect(sheet().getByTestId('evidence-sheet.a11y.unlocked')).toBeTruthy();
    expect(sheet().getAllByTestId('evidence-sheet.basis.body').length).toBeGreaterThan(0);
    expect(sheet().queryByTestId('evidence-lock-panel')).toBeNull();
    expect(sheet().getByText(REWARD_TAG)).toBeTruthy();
    await goBack();
    // 시트 밖의 근거 아이콘도 열린 모습입니다(D118).
    expect(screen.getAllByTestId('evidence-icon-unlocked', HIDDEN).length).toBeGreaterThan(0);
  });

  // 30초 내내 확인 중 표시가 움직여, 화면 갱신이 많아 오래 걸립니다.
  test('권한이 오지 않으면 30초 뒤 토스트로 알리고 다시 잠급니다', async () => {
    await openToday('reward-timeout');
    await openEvidence();
    await watchAd();
    await skipTime(GRANT_TIMEOUT_MS);
    expect(screen.getByLabelText(ko.evidenceSheetUnlockFailed)).toBeTruthy();
    expect(sheet().getByRole('button', { name: ko.evidenceSheetLockCta })).toBeEnabled();
  }, 20_000);

  test('확인하는 중에 시트를 닫으면 더 묻지 않고 토스트도 없습니다', async () => {
    const app = await openToday('reward-timeout');
    await openEvidence();
    await watchAd();
    await advanceTime(GRANT_INTERVAL_MS);
    await goBack();
    const asked = app.server.requestsOf('getEntitlements').length;
    await skipTime(GRANT_TIMEOUT_MS * 2);
    expect(app.server.requestsOf('getEntitlements')).toHaveLength(asked);
    expect(screen.queryByLabelText(ko.evidenceSheetUnlockFailed)).toBeNull();
    // 가짜 시계로 30초의 움직임을 모두 돌려 오래 걸립니다.
  }, 15_000);

  test('광고를 표시하지 못하면 토스트로 알립니다', async () => {
    await openToday('reward-failed');
    await openEvidence();
    await watchAd();
    await advanceTime(100);
    expect(screen.getByLabelText(ko.errorUnexpected)).toBeTruthy();
    expect(lockedSections()).toHaveLength(2);
  });

  test('권한이 생긴 뒤 다시 받지 못하면 시트에 오류를 보이고, 다시 시도하면 엽니다', async () => {
    covers({ states: ['evidence-sheet:error'] });
    let failures = 0;
    await openToday('reward-unlock', (request) => {
      if (failures === 0 || !isDaily(request)) return undefined;
      failures -= 1;
      return problemResponse(503, 'internal');
    });
    await openEvidence();
    failures = 1;
    await watchAd();
    await advanceTime(GRANT_INTERVAL_MS * 2 + 100);
    await settleApp();
    expect(sheet().getByText(ko.actionRetry)).toBeTruthy();
    expect(sheet().queryByTestId('evidence-lock-panel')).toBeNull();

    await fireEvent.press(sheet().getByText(ko.actionRetry));
    await settleApp();
    expect(sheet().queryByText(ko.actionRetry)).toBeNull();
    expect(sheet().getAllByTestId('evidence-sheet.basis.body').length).toBeGreaterThan(0);
  });
});

describe('열린 근거', () => {
  test('판정 근거와 원전을 순서대로 보입니다', async () => {
    await openToday('evidence-unlocked', (request) =>
      isDaily(request) ? jsonResponse(dailyWith('unlocked')) : undefined,
    );
    await openEvidence();
    expect(sheet().getAllByTestId('evidence-sheet.basis.body')).toHaveLength(2);
    expect(sheet().getAllByTestId('evidence-sheet.source.quote')).toHaveLength(1);
    expect(sheet().getByLabelText('셋째 근거')).toBeTruthy();
    expect(sheet().getByText(REWARD_TAG)).toBeTruthy();
  });

  test('권한을 모르는 채 열렸으면 이용권을 한 번 물어 끝나는 때를 압니다', async () => {
    const app = await openToday('ad-free-active', (request) => {
      if (isDaily(request)) return jsonResponse(dailyWith('unlocked'));
      if (pathOfRequest(request) !== '/v1/me/entitlements') return undefined;
      return jsonResponse({
        adFree: { active: true },
        insight: { active: true, source: 'ad_free_pass', expiresAt: '2026-11-12T03:00:00Z' },
      });
    });
    await openEvidence();
    const date = ko.evidenceSheetUnlockUntilDate({ date: '2026년 11월 12일' });
    expect(sheet().getByText(date)).toBeTruthy();
    expect(app.reporter.errors).toEqual([]);
  });
});

describe('권한이 끝나면(D132)', () => {
  /** 권한이 끝나기 한 시간 전에서 시작합니다. 다시 받은 응답은 잠겨 있습니다. */
  async function openBeforeExpiry() {
    const offset = Date.parse('2026-10-13T13:00:00+09:00') - Date.now();
    const requested: string[] = [];
    await openToday(
      'evidence-unlocked',
      (request) => {
        if (!isDaily(request)) return undefined;
        requested.push(pathOfRequest(request));
        return jsonResponse(dailyWith(requested.length === 1 ? 'unlocked' : 'locked'));
      },
      { now: () => new Date(Date.now() + offset) },
    );
    return requested;
  }

  test('오늘 응답을 한 번 다시 받습니다. 보던 시트는 닫을 때까지 그대로이고, 다시 열면 잠깁니다', async () => {
    const requested = await openBeforeExpiry();
    await openEvidence();
    expect(sheet().getByLabelText('첫째 근거')).toBeTruthy();
    await skipTime(HOUR);
    expect(requested).toHaveLength(2);
    expect(sheet().getByLabelText('첫째 근거')).toBeTruthy();
    expect(sheet().getByText(REWARD_TAG)).toBeTruthy();
    expect(sheet().queryByTestId('evidence-lock-panel')).toBeNull();

    await goBack();
    expect(screen.queryByTestId('evidence-icon-unlocked', HIDDEN)).toBeNull();
    await openEvidence();
    expect(lockedSections()).toHaveLength(2);
    expect(sheet().queryByText(REWARD_TAG)).toBeNull();
  });
});

test('시트를 연 채 자정을 넘기면 광고로 풀 수 없습니다(A141)', async () => {
  const offset = Date.parse('2026-10-13T23:59:00+09:00') - Date.now();
  await openToday('member', undefined, { now: () => new Date(Date.now() + offset) });
  await openEvidence();
  expect(sheet().getByRole('button', { name: ko.evidenceSheetLockCta })).toBeEnabled();
  await skipTime(60_000);
  expect(sheet().getByRole('button', { name: ko.evidenceSheetLockCta })).toBeDisabled();
  expect(sheet().getByText(ko.evidenceSheetLockUnavailable)).toBeTruthy();
});
