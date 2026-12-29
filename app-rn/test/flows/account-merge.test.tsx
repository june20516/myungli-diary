import { act, fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, changingProfile, openWithNetwork } from '../support/diary-flow';
import { jsonResponse, pathOfRequest, problemResponse } from '../support/fake-server';
import { countRows } from '../support/node-database';
import { endFlowTest, goTo, prepareFlowTest, press } from '../support/onboarding';
import { settleApp } from '../support/scenario-app';

import type { components } from '@/core/api/gen/schema';
import { type AppLanguage, messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];

const { ko, en } = messagesByLanguage;
const PREVIEW = '/v1/me/merge/preview';
const MERGE = '/v1/me/merge';
const NOT_OTHER = 'account-merge.not-other.body';
const ERROR = 'account-merge.error';
const CTA = 'account-merge.cta.merge';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

async function openMerge(answer?: Answer, scenario = 'member') {
  const app = await openWithNetwork(scenario, answer);
  await goTo('login-methods');
  await press('login-methods.merge.cta');
  return app;
}
const pickOther = () => press('account-choice-other');
/** Google로 인증하고 다른 계정의 프로필을 골라 확인까지 합니다. */
async function mergeWithGoogle() {
  await press('account-merge.google');
  await pickOther();
  await press(CTA);
  await press('dialog-confirm');
}
const backButton = () => inside('account-merge').queryByLabelText(ko.appBarBack);
const goBack = async () => {
  await act(async () => {
    await back.press();
  });
  await settleApp();
};

/** 요약을 바꿔 답합니다. */
const changingSummary =
  (change: (summary: Schemas['MergeSummary']) => Schemas['MergeSummary']): Answer =>
  async (request, server) => {
    const response = await server.send(request);
    if (pathOfRequest(request) !== PREVIEW) return response;
    const preview = (await response.json()) as Schemas['MergePreview'];
    return jsonResponse({ ...preview, summary: change(preview.summary) });
  };

describe('인증', () => {
  test.each([
    ['이 계정의 수단', 'kakao', ko.accountMergeNotOtherBodySelf],
    ['연결된 계정이 없는 수단', 'apple', ko.accountMergeNotOtherBodyNone],
  ])('%s이면 합칠 수 없는 까닭을 알리고 인증에 남습니다', async (_, provider, text) => {
    covers({ states: ['account-merge:error'], decisions: ['D85'] });
    await openMerge();
    expectAppBarTitle('account-merge', ko.accountMergeBarTitle);
    await press(`account-merge.${provider}`);
    expect(screen.getByTestId(NOT_OTHER)).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
    await press('dialog-confirm');
    expect(screen.getByTestId('account-merge.auth.body')).toBeTruthy();
  });

  test('요약을 받는 동안 뼈대를 보이고, 받지 못하면 알리고 인증으로 돌아갑니다', async () => {
    covers({ states: ['account-merge:loading', 'account-merge:error'] });
    let answerPreview: (response: Response) => void = () => undefined;
    const held = new Promise<Response>((resolve) => {
      answerPreview = resolve;
    });
    await openMerge((request) => (pathOfRequest(request) === PREVIEW ? held : null));
    await press('account-merge.google');
    expect(screen.getByTestId('account-merge.summary.loading')).toBeTruthy();
    answerPreview(problemResponse(503, 'service.unavailable'));
    await settleApp();
    expect(screen.getByTestId(ERROR)).toBeTruthy();
    await press('dialog-confirm');
    expect(screen.getByTestId('account-merge.auth.body')).toBeTruthy();
  });
});

describe('고르기', () => {
  const summaryLines = () =>
    inside('account-merge')
      .getAllByLabelText(
        new RegExp(
          `^(${ko.accountMergeSummaryDiary}|${ko.accountMergeSummaryEvent}|${ko.accountMergeSummaryAdFree}),`,
        ),
      )
      .map(({ props }) => props.accessibilityLabel as string);

  test('일기, 일정, 광고 제거 순서로 가져올 기록을 보입니다', async () => {
    await openMerge();
    await press('account-merge.google');
    expect(summaryLines()).toEqual([
      `${ko.accountMergeSummaryDiary}, ${ko.accountMergeSummaryDiaryCount({ count: 2 })}`,
      `${ko.accountMergeSummaryEvent}, ${ko.accountMergeSummaryEventCount({ count: 0 })}`,
      `${ko.accountMergeSummaryAdFree}, ${ko.accountMergeSummaryAdFreeDays({ days: 12 })}`,
    ]);
    expect(screen.getByTestId('account-merge.overlap.notice')).toBeTruthy();
  });

  test('가져올 광고 제거와 겹치는 날이 없으면 그 줄과 안내가 없습니다', async () => {
    await openMerge(
      changingSummary((summary) => ({
        ...summary,
        diaries: 0,
        overlapDays: 0,
        addedDays: { adFree: 0 },
      })),
    );
    await press('account-merge.google');
    expect(summaryLines()).toEqual([
      `${ko.accountMergeSummaryDiary}, ${ko.accountMergeSummaryDiaryCount({ count: 0 })}`,
      `${ko.accountMergeSummaryEvent}, ${ko.accountMergeSummaryEventCount({ count: 0 })}`,
    ]);
    expect(screen.queryByTestId('account-merge.overlap.notice')).toBeNull();
  });

  test('음력 윤달 생일은 윤달까지, 시각을 모르면 모른다고 적습니다', async () => {
    await openMerge(
      changingSummary(({ current, ...summary }) => ({
        ...summary,
        current: {
          ...current,
          ...(current.birth && {
            birth: { ...current.birth, calendar: 'lunar' as const, isLeapMonth: true },
          }),
        },
      })),
    );
    await press('account-merge.google');
    const date = '1990. 5. 15.';
    expect(
      screen.getByText(
        ko.accountChoiceSajuLeap({ date, calendar: ko.calendarLunar, time: '오후 2:30' }),
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        ko.accountChoiceSajuNoTime({ date: '1992. 8. 3.', calendar: ko.calendarSolar }),
      ),
    ).toBeTruthy();
  });

  test('사주 정보가 없는 계정은 없다고 적습니다', async () => {
    await openMerge(changingSummary((summary) => ({ ...summary, other: { status: 'none' } })));
    await press('account-merge.google');
    expect(screen.getByText(ko.accountChoiceSajuEmpty)).toBeTruthy();
  });

  test('프로필을 골라 확인까지 해야 합칩니다', async () => {
    const { server } = await openMerge();
    await press('account-merge.google');
    await press(CTA);
    expect(screen.queryByTestId('account-merge.merge.confirm')).toBeNull();
    await pickOther();
    await press(CTA);
    expect(screen.getByTestId('account-merge.merge.confirm')).toBeTruthy();
    await press('dialog-cancel');
    expect(server.requestsOf('mergeAccounts')).toHaveLength(0);
  });

  test('뒤로 가면 그만두고, 다시 열면 인증부터 합니다', async () => {
    await openMerge();
    await press('account-merge.google');
    await goBack();
    expect(screen.queryByTestId('account-merge')).toBeNull();
    await press('login-methods.merge.cta');
    expect(screen.getByTestId('account-merge.auth.body')).toBeTruthy();
  });
});

describe('합치기', () => {
  /** 합치기 화면 아래에서 보고 있는 것들. */
  const received = ['/v1/daily/2026-10-13'];

  test('합치면 로그인 수단으로 돌아가고, 같은 계정과 토큰에 새 내 정보가 보입니다', async () => {
    covers({
      exits: ['login-methods>account-merge', 'account-merge>login-methods'],
      decisions: ['D85'],
    });
    const { server, tokens, network } = await openMerge();
    const refreshToken = await tokens.refreshToken();
    await mergeWithGoogle();
    expect(screen.queryByTestId('account-merge')).toBeNull();
    expect(inside('login-methods').getByTestId('login-methods.kakao')).toBeTruthy();
    expect(await tokens.refreshToken()).toBe(refreshToken);
    expect(server.requestsOf('mergeAccounts').map(({ body }) => body)).toEqual([
      expect.objectContaining({ profile: 'other' }),
    ]);
    expect(network.countOf('/v1/me/identities')).toBeGreaterThan(1);

    await goTo('settings');
    const adFree = inside('settings').getByTestId('settings.ad-free.label');
    expect(adFree.props.accessibilityLabel).toContain('2026년 10월 25일');
  });

  test('합치는 동안에는 뒤로 갈 수 없습니다', async () => {
    let answerMerge: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      answerMerge = resolve;
    });
    await openMerge((request, server) =>
      pathOfRequest(request) === MERGE ? released.then(() => server.send(request)) : null,
    );
    expect(backButton()).toBeTruthy();
    await mergeWithGoogle();
    expect(backButton()).toBeNull();
    await goBack();
    expect(screen.getByTestId('account-merge')).toBeTruthy();
    answerMerge();
    await settleApp();
    expect(screen.queryByTestId('account-merge')).toBeNull();
  });

  test('약관 동의가 필요해지면 로그인 수단 대신 그 화면을 엽니다', async () => {
    await openMerge(async (request, server) => {
      const response = await server.send(request);
      if (pathOfRequest(request) !== MERGE) return response;
      const me = (await response.json()) as Schemas['Me'];
      return jsonResponse({
        ...me,
        consentRequired: true,
        requiredConsents: [{ document: 'terms', version: '2026-10-01' }],
      });
    });
    await mergeWithGoogle();
    expect(screen.getByTestId('consent')).toBeTruthy();
  });

  test('앱의 언어와 시간대가 합친 뒤 프로필의 것으로 바뀌고, 그동안 기기 언어를 보이지 않습니다', async () => {
    let language: AppLanguage = 'ko';
    const { network, server } = await openMerge(
      changingProfile((profile) => ({ ...profile, language })),
    );
    let answerProfile: () => void = () => undefined;
    const released = new Promise<void>((resolve) => {
      answerProfile = resolve;
    });
    const { answer } = network;
    // 시간대를 맞추는 PATCH도 새 프로필로 답하므로 함께 붙잡습니다.
    network.answer = (request, fake) =>
      pathOfRequest(request) === '/v1/me/profile'
        ? released.then(async () => (await answer(request, fake)) ?? fake.send(request))
        : answer(request, fake);
    language = 'en';
    await mergeWithGoogle();
    expect(inside('login-methods').getByText(ko.loginMethodsMergeCta)).toBeTruthy();
    answerProfile();
    await settleApp();
    expect(inside('login-methods').getByText(en.loginMethodsMergeCta)).toBeTruthy();
    expect(server.requestsOf('getProfile').length).toBeGreaterThan(0);
  });

  test('성공하면 받아 둔 응답과 일기 초안을 버리고 다시 받으며, 기기 플래그는 남깁니다', async () => {
    const { database, network } = await openMerge();
    database.execSync(`INSERT INTO device_flags (key, value) VALUES ('merge-test', '1')`);
    database.execSync(
      `INSERT INTO diary_drafts (account_id, date, body, updated_at) VALUES ('a', '2026-10-13', '초안', 0)`,
    );
    const before = received.map(network.countOf);
    database.execSync(`UPDATE cached_responses SET json = '{}'`);
    await mergeWithGoogle();
    received.forEach((path, index) => {
      expect(network.countOf(path)).toBe((before[index] ?? 0) + 1);
    });
    expect(countRows(database, 'diary_drafts')).toBe(0);
    expect(
      database.getFirstSync<{ count: number }>(
        `SELECT count(*) AS count FROM cached_responses WHERE json = '{}'`,
      )?.count,
    ).toBe(0);
    expect(
      database.getFirstSync(`SELECT value FROM device_flags WHERE key = 'merge-test'`),
    ).toBeTruthy();
  });

  test('실패하면 알리고 고른 것과 받아 둔 응답을 그대로 둡니다', async () => {
    covers({ states: ['account-merge:error'] });
    const { database } = await openMerge((request) =>
      pathOfRequest(request) === MERGE ? problemResponse(503, 'service.unavailable') : null,
    );
    const cached = countRows(database, 'cached_responses');
    expect(cached).toBeGreaterThan(0);
    await mergeWithGoogle();
    expect(screen.getByText(ko.accountMergeError)).toBeTruthy();
    await press('dialog-confirm');
    expect(screen.getByTestId('account-choice-other').props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(countRows(database, 'cached_responses')).toBe(cached);
  });

  test('토큰이 끝났으면 알리고 인증부터 다시 합니다', async () => {
    await openMerge(undefined, 'merge-token-invalid');
    await mergeWithGoogle();
    expect(screen.getByText(ko.errorMergeTokenInvalid)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    await settleApp();
    expect(screen.getByTestId('account-merge.auth.body')).toBeTruthy();
  });
});
