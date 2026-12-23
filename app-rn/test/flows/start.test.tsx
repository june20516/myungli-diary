import type * as localization from 'expo-localization';
import { getCalendars, getLocales } from 'expo-localization';
import { act, fireEvent, screen } from 'expo-router/testing-library';
import { AppState } from 'react-native';

import { mockBackButton } from '../support/back-button';
import { covers } from '../support/covers';
import { setFontScale } from '../support/design-harness';
import { measureAt } from '../support/measure-layout';
import { countRows } from '../support/node-database';
import { openScenario, settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';
import { openStore, StoreUnavailable } from '@/core/platform/store-launcher';
import { createDeviceFlags, UPDATE_RECOMMEND_DISMISSED_KEY } from '@/core/storage/device-flags';
import type { DevSession } from '@/dev/dev-session';
import { createOnboardingDraftStore } from '@/features/onboarding/data/onboarding-draft-store';
import { EMPTY_DRAFT } from '@/features/onboarding/model/onboarding-draft';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('expo-localization', () => {
  const actual = jest.requireActual<typeof localization>('expo-localization');
  const getLocales = jest.fn(actual.getLocales);
  return {
    ...actual,
    getLocales,
    useLocales: getLocales,
    getCalendars: jest.fn(actual.getCalendars),
  };
});
jest.mock('@/core/platform/store-launcher', () => ({
  ...jest.requireActual<object>('@/core/platform/store-launcher'),
  openStore: jest.fn(),
}));

const ko = messagesByLanguage.ko;

const setDeviceLanguage = (languageCode: string) => {
  const [locale] = jest.requireActual<typeof localization>('expo-localization').getLocales();
  jest.mocked(getLocales).mockReturnValue([{ ...locale, languageCode }]);
};
const setDeviceTimezone = (timeZone: string) => {
  const [calendar] = jest.requireActual<typeof localization>('expo-localization').getCalendars();
  jest.mocked(getCalendars).mockReturnValue([{ ...calendar, timeZone }]);
};

let back: ReturnType<typeof mockBackButton>;
let listenAppState: jest.SpyInstance<unknown, Parameters<typeof AppState.addEventListener>>;
beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
  back = mockBackButton();
  listenAppState = jest.spyOn(AppState, 'addEventListener');
  setDeviceLanguage('ko');
  setDeviceTimezone('Asia/Seoul');
  jest.mocked(openStore).mockReset().mockResolvedValue();
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const press = async (testID: string) => {
  await fireEvent.press(screen.getByTestId(testID));
  await settleApp();
};

describe('갈래의 첫 화면', () => {
  test.each([
    ['new-user', 'welcome'],
    ['consent-required', 'consent'],
    ['profile-required', 'onboard-call'],
    ['member-new-device', 'notify-ask'],
    ['member', 'today'],
    ['force-update', 'force-update'],
  ])('%s 시나리오는 %s을 엽니다', async (scenario, screenId) => {
    covers({
      exits: [
        'launch>welcome',
        'launch>consent',
        'launch>onboard-call',
        'launch>notify-ask',
        'launch>today',
        'launch>force-update',
      ],
      decisions: ['D157'],
    });
    await openScenario(scenario);
    expect(screen.getByTestId(screenId)).toBeTruthy();
  });

  test('계산하는 동안은 빈 바탕이고, 스크린리더에만 불러오는 중이라고 알립니다', async () => {
    covers({ states: ['launch:loading'] });
    await openScenario('member', { send: () => new Promise(() => undefined) });
    expect(screen.getByTestId('launch')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: ko.skeletonLabel })).toBeTruthy();
    expect(screen.queryByText(/./)).toBeNull();
  });

  test('연결이 안 되면 알리고, 다시 시도하면 이어집니다', async () => {
    covers({ states: ['launch:offline'] });
    let isOnline = false;
    const app = await openScenario('member', {
      send: (request) => (isOnline ? app.server.send(request) : Promise.reject(new OfflineError())),
    });
    expect(screen.getByText(ko.errorOffline)).toBeTruthy();
    isOnline = true;
    await fireEvent.press(screen.getByText(ko.actionRetry));
    await settleApp();
    expect(screen.getByTestId('today')).toBeTruthy();
    expect(app.reporter.errors).toEqual([]);
  });
});

describe('업데이트가 필요하면(force-update)', () => {
  test('버튼은 스토어를 엽니다', async () => {
    await openScenario('force-update');
    expect(screen.getByText(ko.forceUpdateNoticeHead)).toBeTruthy();
    expect(screen.getByText(ko.forceUpdateNoticeBody)).toBeTruthy();
    await press('force-update.cta.store');
    expect(openStore).toHaveBeenCalledTimes(1);
  });

  test('스토어를 열지 못하면 알리고, 다시 누를 수 있습니다', async () => {
    jest.mocked(openStore).mockRejectedValueOnce(new StoreUnavailable());
    measureAt(700);
    const { reporter } = await openScenario('force-update');
    await press('force-update.cta.store');
    expect(screen.getByLabelText(ko.errorUnexpected)).toBeTruthy();
    expect(reporter.errors).toEqual([{ errorType: 'StoreUnavailable' }]);
    await press('force-update.cta.store');
    expect(openStore).toHaveBeenCalledTimes(2);
  });

  test('시스템 뒤로 가기로 벗어나지 못합니다', async () => {
    await openScenario('force-update');
    expect(await back.press()).toBe(true);
    expect(screen.getByTestId('force-update')).toBeTruthy();
  });
});

describe('권장 업데이트 대화창(D154)', () => {
  const isAsked = () => screen.queryByText(ko.todayUpdateRecommendHead) !== null;
  const answer = async (label: string) => {
    await fireEvent.press(screen.getByText(label));
    await settleApp();
  };
  const dismissed = ({ database }: Awaited<ReturnType<typeof openScenario>>) =>
    createDeviceFlags(database).read(UPDATE_RECOMMEND_DISMISSED_KEY);

  test('"나중에"를 고르면 그 버전을 기기에 남깁니다', async () => {
    covers({ decisions: ['D154'] });
    const app = await openScenario('update-recommend');
    expect(isAsked()).toBe(true);
    await answer(ko.todayUpdateRecommendCtaLater);
    expect(isAsked()).toBe(false);
    expect(await dismissed(app)).toBe('1.0.1');
  });

  test('뒤로 가기로 닫아도 "나중에"입니다', async () => {
    const app = await openScenario('update-recommend');
    await back.press();
    await settleApp();
    expect(isAsked()).toBe(false);
    expect(await dismissed(app)).toBe('1.0.1');
  });

  test('"업데이트"는 스토어를 열고, 기록은 남기지 않습니다', async () => {
    const app = await openScenario('update-recommend');
    await answer(ko.todayUpdateRecommendCtaUpdate);
    expect(openStore).toHaveBeenCalledTimes(1);
    expect(await dismissed(app)).toBeNull();
  });

  test.each(['member', 'force-update'])('%s 시나리오에서는 뜨지 않습니다', async (scenario) => {
    await openScenario(scenario);
    expect(isAsked()).toBe(false);
  });
});

describe('로그아웃', () => {
  test('열린 확인 창을 취소로 닫고 welcome을 엽니다', async () => {
    const app = await openScenario('update-recommend');
    expect(screen.getByText(ko.todayUpdateRecommendHead)).toBeTruthy();
    await act(() => app.tokens.signOut());
    await settleApp();
    expect(screen.queryByText(ko.todayUpdateRecommendHead)).toBeNull();
    expect(screen.getByTestId('welcome')).toBeTruthy();
    expect(openStore).not.toHaveBeenCalled();
  });

  test('기기에 남은 것을 지우고, 이전 계정의 언어를 따르지 않습니다', async () => {
    setDeviceLanguage('ja');
    const app = await openScenario('member');
    // 프로필을 저장한 응답이 사본이 되어 앱 언어를 정합니다(A60).
    setDeviceTimezone('Asia/Tokyo');
    await resume();
    expect(screen.getByRole('tab', { name: '오늘' })).toBeTruthy();
    expect(countRows(app.database, 'cached_responses')).toBeGreaterThan(0);

    await act(() => app.tokens.signOut());
    await settleApp();
    expect(countRows(app.database, 'cached_responses')).toBe(0);
    expect(app.push.deletedTokens).toBe(1);
    const languages = app.server.requestsOf('getAppConfig').map(({ headers }) => {
      return headers.get('Accept-Language');
    });
    expect(languages).toEqual(['ja', 'ja']);
  });
});

const resume = async () => {
  await act(() => {
    for (const [event, listener] of listenAppState.mock.calls)
      if (event === 'change') listener('active');
  });
  await settleApp();
};

describe('기기 시간대', () => {
  const sentTimezones = ({ server }: Awaited<ReturnType<typeof openScenario>>) =>
    server.requestsOf('updateProfile').map(({ body }) => body);

  test('ready가 되면 한 번, 앱으로 돌아왔을 때 바뀌었으면 다시 알립니다', async () => {
    const app = await openScenario('member');
    expect(sentTimezones(app)).toEqual([{ currentTimezone: 'Asia/Seoul' }]);
    await resume();
    expect(sentTimezones(app)).toHaveLength(1);
    setDeviceTimezone('America/Los_Angeles');
    await resume();
    expect(sentTimezones(app)[1]).toEqual({ currentTimezone: 'America/Los_Angeles' });
  });

  test('로그아웃 상태에서는 알리지 않습니다', async () => {
    const app = await openScenario('new-user');
    await resume();
    expect(sentTimezones(app)).toEqual([]);
  });
});

test('프로필이 있는 계정이면 남은 온보딩 입력을 지웁니다', async () => {
  const leaveInput = ({ database }: DevSession) =>
    createOnboardingDraftStore(database).write({ ...EMPTY_DRAFT, honorific: '별님' });
  const member = await openScenario('member', {}, leaveInput);
  expect(countRows(member.database, 'onboarding_inputs')).toBe(0);
  await screen.unmount();

  const guest = await openScenario('new-user', {}, leaveInput);
  expect(countRows(guest.database, 'onboarding_inputs')).toBe(1);
});
