import { fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { mockAppResume } from '../support/app-resume';
import { inside, openMySajuTab } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, changingProfile, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  goTo,
  KOREAN_DEVICE,
  prepareFlowTest,
  press,
  pressTwice,
  problemText,
} from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';
import { scrollWheel } from '../support/wheel';

import type { ScreenId } from '@/core/ia/ia';
import { messagesByLanguage } from '@/core/l10n/messages';
import { openNotificationSettings } from '@/core/platform/notification-settings';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('@/core/platform/notification-settings', () => ({
  openNotificationSettings: jest.fn(() => Promise.resolve()),
}));

const { ko, en } = messagesByLanguage;
const NOTIFY = 'settings.row.notify';
const LANGUAGE = 'settings.row.language';
const SAVE = 'settings.notify.save';
const TOGGLE = 'settings.notify.toggle';
const BIRTHPLACE_NOTICE = 'settings.language.birthplace-notice';
const PROFILE = '/v1/me/profile';
const LOGOUT = '/v1/auth/logout';

let back: ReturnType<typeof prepareFlowTest>;
let resume: ReturnType<typeof mockAppResume>;
beforeEach(() => {
  back = prepareFlowTest();
  resume = mockAppResume();
  jest.mocked(openNotificationSettings).mockClear();
});
afterEach(endFlowTest);

async function openSettings(scenario?: string, answer?: Answer) {
  const app = await openWithNetwork(scenario, answer);
  await goTo('settings');
  return app;
}
type App = Awaited<ReturnType<typeof openSettings>>;

const row = (testID: string) => inside('settings').getByTestId(testID);
/** 시작할 때 보내는 기기 시간대를 뺀, 이 화면이 저장한 프로필. */
const savedProfiles = ({ server }: App) =>
  server
    .requestsOf('updateProfile')
    .map(({ body }) => body as object)
    .filter((body) => !('currentTimezone' in body));
const sentNotifications = ({ server }: App) =>
  server.requestsOf('updateDeviceNotification').map(({ body }) => body);
const isNotificationSave = (request: Request) =>
  request.method === 'PUT' && pathOfRequest(request).endsWith('/notification');
const unavailable = () => problemResponse(503, 'service.unavailable');

/** 첫 요청 하나만 실패하게 합니다. */
function failingOnce(matches: (request: Request) => boolean): Answer {
  let hasFailed = false;
  return (request) => {
    if (hasFailed || !matches(request)) return null;
    hasFailed = true;
    return unavailable();
  };
}

/** 풀 때까지 답을 붙잡습니다. */
function holding(matches: (request: Request) => boolean) {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const answer: Answer = (request, server) =>
    matches(request) ? released.then(() => server.send(request)) : null;
  return {
    answer,
    release: () => {
      release();
    },
  };
}

describe('목록', () => {
  test('네 묶음의 줄과 지금 값을 보입니다(A59, D79)', async () => {
    covers({ exits: ['my-saju>settings'], decisions: ['D79'] });
    await openWithNetwork();
    await openMySajuTab();
    await fireEvent.press(inside('my-saju').getByLabelText(ko.settingsBarTitle));
    await settleApp();
    expectAppBarTitle('settings', ko.settingsBarTitle);
    const labels = inside('settings')
      .getAllByTestId(/^settings\.(row\.|ad-free\.label$)/)
      .map(({ props }) => props.accessibilityLabel as string);
    expect(labels).toEqual([
      `${ko.settingsNotifyLabel}, ${ko.settingsNotifyOff}`,
      `${ko.settingsLanguageLabel}, 한국어`,
      ko.settingsAdFreeLabel,
      ko.loginMethodsBarTitle,
      ko.profileEditBarTitle,
      ko.calcBasisBarTitle,
      ko.legalBarTitle,
      ko.settingsContactLabel,
      ko.settingsLogoutLabel,
      ko.accountDeleteBarTitle,
    ]);
  });

  test.each<[string, ScreenId]>([
    ['settings.ad-free.label', 'ad-free'],
    ['settings.row.login-methods', 'login-methods'],
    ['settings.row.profile-edit', 'profile-edit'],
    ['settings.row.calc-basis', 'calc-basis'],
    ['settings.row.legal', 'legal'],
    ['settings.row.contact', 'contact'],
    ['settings.row.account-delete', 'account-delete'],
  ])('%s 줄은 %s 화면을 한 번만 엽니다', async (testID, screenId) => {
    covers({
      exits: [
        'settings>ad-free',
        'settings>login-methods',
        'settings>profile-edit',
        'settings>calc-basis',
        'settings>legal',
        'settings>contact',
        'settings>account-delete',
      ],
    });
    await openSettings();
    await pressTwice(row(testID));
    expect(screen.getByTestId(screenId)).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen.queryByTestId(screenId)).toBeNull();
    expect(row(testID)).toBeTruthy();
  });

  test('광고 제거권이 있으면 끝나는 날을 프로필 시간대로 보입니다', async () => {
    covers({ decisions: ['D53'] });
    await openSettings('ad-free-active');
    const until = ko.settingsAdFreeLabelActive({ date: '2026년 11월 12일' });
    expect(row('settings.ad-free.label')).toHaveProp(
      'accessibilityLabel',
      `${ko.settingsAdFreeLabel}, ${until}`,
    );
  });

  test('프로필을 받지 못하면 알리고, 줄을 누르면 다시 받습니다(#312)', async () => {
    let isFailing = true;
    const app = await openWithNetwork('member', (request) =>
      isFailing && pathOfRequest(request) === PROFILE ? unavailable() : null,
    );
    await goTo('settings');
    expect(screen.getByText(problemText('ko', 'service.unavailable'))).toBeTruthy();
    expect(row(NOTIFY)).toHaveProp('accessibilityLabel', ko.settingsNotifyLabel);
    isFailing = false;
    const asked = app.network.countOf(PROFILE);
    await press(LANGUAGE);
    expect(app.network.countOf(PROFILE)).toBe(asked + 1);
    expect(row(LANGUAGE)).toHaveProp('accessibilityLabel', `${ko.settingsLanguageLabel}, 한국어`);
    expect(screen.queryByTestId('settings.language.en')).toBeNull();
  });
});

describe('버전(D154, A209)', () => {
  const UPDATE_ID = '01a2bf53-8ddc-78f6-8194-6577f44ff594';

  test.each([
    ['7', null, '버전 1.2.3 (7) staging', 'label-staging'],
    ['7', UPDATE_ID, '버전 1.2.3 (7, OTA 01a2bf53) staging', 'label-staging'],
    [null, null, '버전 1.2.3', 'label'],
    [null, UPDATE_ID, '버전 1.2.3 (01a2bf53)', 'label'],
  ])('staging 빌드 번호 %s, OTA %s: "%s"', async (stagingBuild, updateId, text, slot) => {
    covers({ decisions: ['D154'] });
    await openScenario('member', {
      device: KOREAN_DEVICE,
      appVersion: '1.2.3',
      stagingBuild,
      updateId,
    });
    await goTo('settings');
    expect(row(`settings.version.${slot}`)).toHaveTextContent(text);
  });
});

describe('알림(D157)', () => {
  const on = (time: string) => ({ status: 'enabled', time });
  const notifyValue = () => row(NOTIFY).props.accessibilityLabel as string;

  test('켜면 토큰과 함께 다시 등록해 저장하고, 시각만 바꾸거나 끌 때는 등록하지 않습니다', async () => {
    covers({ decisions: ['D18', 'D157'] });
    const app = await openSettings();
    const ask = jest.spyOn(app.push, 'requestPermission');
    const registered = app.server.requestsOf('registerDevice').length;

    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(app.server.requestsOf('registerDevice')).toHaveLength(registered + 1);
    expect(sentNotifications(app)).toEqual([on('08:00')]);
    expect(savedProfiles(app)).toEqual([]);
    expect(screen.queryByTestId(SAVE)).toBeNull();
    expect(notifyValue()).toContain('오전 8:00');

    await press(NOTIFY);
    await scrollWheel('time-picker-minute', 6);
    await settleApp();
    await press(SAVE);
    expect(sentNotifications(app).at(-1)).toEqual(on('08:30'));
    expect(notifyValue()).toContain('오전 8:30');

    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    expect(sentNotifications(app).at(-1)).toEqual({ status: 'disabled' });
    expect(notifyValue()).toContain(ko.settingsNotifyOff);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(app.server.requestsOf('registerDevice')).toHaveLength(registered + 1);
  });

  test('거절하면 기기 설정으로 안내하고, 허용하고 돌아오면 이어서 저장합니다', async () => {
    const app = await openSettings();
    app.push.isGranted = false;
    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    expect(sentNotifications(app)).toEqual([]);
    expect(screen.getByLabelText(ko.settingsNotifyDeniedBody)).toBeTruthy();

    await press('settings.notify.denied.cta');
    expect(openNotificationSettings).toHaveBeenCalledTimes(1);
    await resume();
    expect(screen.getByTestId('settings.notify.denied.cta')).toBeTruthy();
    expect(sentNotifications(app)).toEqual([]);

    app.push.isGranted = true;
    await resume();
    expect(sentNotifications(app)).toEqual([on('08:00')]);
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
  });

  test('거절된 뒤 끄면 안내가 빠지고, 저장하지 않고 닫습니다', async () => {
    const app = await openSettings();
    app.push.isGranted = false;
    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    await press(TOGGLE);
    expect(screen.queryByLabelText(ko.settingsNotifyDeniedBody)).toBeNull();
    await press(SAVE);
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
    expect(sentNotifications(app)).toEqual([]);
  });

  test('등록하지 못하면 시트에서 알리고, 다시 시도하면 저장합니다', async () => {
    const app = await openSettings();
    app.network.answer = failingOnce((request) => pathOfRequest(request) === '/v1/devices');
    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    expect(screen.getByLabelText(ko.settingsNotifyRegisterFailed)).toBeTruthy();
    expect(screen.getByRole('button', { name: ko.settingsNotifyRegisterFailedCta })).toBeTruthy();
    expect(sentNotifications(app)).toEqual([]);
    await press(SAVE);
    expect(sentNotifications(app)).toEqual([on('08:00')]);
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
  });

  test('켜진 채 시각을 저장하지 못하면 토스트로 알리고 시트에 남습니다', async () => {
    const app = await openSettings('member-notify-on');
    app.network.answer = failingOnce(isNotificationSave);
    await press(NOTIFY);
    await scrollWheel('time-picker-minute', 6);
    await settleApp();
    await press(SAVE);
    expect(screen.getByText(problemText('ko', 'service.unavailable'))).toBeTruthy();
    expect(screen.queryByLabelText(ko.settingsNotifyRegisterFailed)).toBeNull();
    expect(screen.getByTestId(TOGGLE)).toBeTruthy();
  });

  test('저장하는 동안 시트의 버튼과 스위치가 꺼집니다', async () => {
    const app = await openSettings();
    const held = holding(isNotificationSave);
    app.network.answer = held.answer;
    await press(NOTIFY);
    await press(TOGGLE);
    await press(SAVE);
    expect(screen.getByTestId(SAVE)).toBeDisabled();
    expect(screen.getByTestId(TOGGLE)).toBeDisabled();
    held.release();
    await settleApp();
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
    expect(row(NOTIFY)).toBeEnabled();
  });

  test('바꾸지 않고 저장하거나 그냥 닫으면 보내지 않습니다', async () => {
    const app = await openSettings();
    await press(NOTIFY);
    await press(SAVE);
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
    await press(NOTIFY);
    await press(TOGGLE);
    await back.press();
    await settleApp();
    expect(screen.queryByTestId(TOGGLE)).toBeNull();
    expect(sentNotifications(app)).toEqual([]);
    expect(notifyValue()).toContain(ko.settingsNotifyOff);
  });

  test('기기 설정에서 권한을 끄고 돌아오면 끄고, 다시 허용해도 켜지 않습니다(#1699)', async () => {
    const app = await openSettings('member-notify-on');
    app.push.isGranted = false;
    await resume();
    expect(sentNotifications(app)).toEqual([{ status: 'disabled' }]);
    expect(notifyValue()).toContain(ko.settingsNotifyOff);
    app.push.isGranted = true;
    await resume();
    expect(sentNotifications(app)).toHaveLength(1);
  });
});

describe('언어(A60)', () => {
  const pick = async (language: string) => {
    await press(LANGUAGE);
    await press(`settings.language.${language}`);
  };

  test('바꾸면 앱이 그 언어가 되고, 고른 출생지는 정보 수정으로 넘어갑니다', async () => {
    covers({
      exits: ['settings>birthplace', 'birthplace>profile-edit'],
      decisions: ['D28', 'D29'],
    });
    const app = await openSettings();
    await press(LANGUAGE);
    expect(screen.getByTestId('settings.language.ko')).toBeChecked();
    expect(screen.getByTestId('settings.language.en')).not.toBeChecked();
    await press('settings.language.en');
    expect(savedProfiles(app)).toEqual([{ language: 'en' }]);
    const notice = within(screen.getByTestId(BIRTHPLACE_NOTICE));
    expect(notice.getByText(en.settingsLanguageBirthplaceNotice)).toBeTruthy();

    await press(`${BIRTHPLACE_NOTICE}.cta`);
    expect(screen).toHavePathnameWithParams('/birthplace?mode=edit');
    expect(screen.queryByLabelText(/^Step/)).toBeNull();
    await fireEvent.changeText(screen.getByTestId('birthplace.search.hint'), 'new');
    await settleApp();
    await fireEvent.press(screen.getByRole('button', { name: /^New York City/ }));
    await settleApp();
    expect(screen).toHavePathname('/profile-edit');
    expect(inside('profile-edit').getByTestId('profile-edit.row.birthplace')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('New York City'),
    );
    expect(screen.getByTestId('profile-edit.save')).toBeEnabled();
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/settings');
    expectAppBarTitle('settings', en.settingsBarTitle);
  });

  test('출생지를 이미 골랐으면 안내하지 않습니다', async () => {
    await openSettings(
      'member',
      changingProfile(({ birth, ...profile }) => ({
        ...profile,
        birth: { ...birth, place: { status: 'city', cityId: '5128581' } },
      })),
    );
    await pick('ja');
    expectAppBarTitle('settings', messagesByLanguage.ja.settingsBarTitle);
    expect(screen.queryByTestId(BIRTHPLACE_NOTICE)).toBeNull();
  });

  test('지금 언어를 누르면 저장하지 않고 닫습니다', async () => {
    const app = await openSettings();
    await pick('ko');
    expect(screen.queryByTestId('settings.language.ko')).toBeNull();
    expect(savedProfiles(app)).toEqual([]);
  });

  test('저장하는 동안 줄이 꺼지고, 실패하면 이전 언어 그대로 알리기만 합니다', async () => {
    const app = await openSettings();
    let release: () => void = () => undefined;
    app.network.answer = (request) =>
      request.method === 'PATCH'
        ? new Promise((resolve) => {
            release = () => {
              resolve(unavailable());
            };
          })
        : null;
    await pick('en');
    expect(row(LANGUAGE)).toBeDisabled();
    release();
    await settleApp();
    expect(screen.getByText(problemText('ko', 'service.unavailable'))).toBeTruthy();
    expect(row(LANGUAGE)).toBeEnabled();
    expectAppBarTitle('settings', ko.settingsBarTitle);
    expect(screen.queryByTestId(BIRTHPLACE_NOTICE)).toBeNull();
  });

  test('모르는 언어의 프로필이면 English로 보입니다(A78)', async () => {
    await openSettings(
      'member',
      changingProfile((profile) => ({ ...profile, language: 'xx' }) as never),
    );
    expect(row(LANGUAGE)).toHaveProp('accessibilityLabel', `${en.settingsLanguageLabel}, English`);
  });
});

describe('로그아웃(A63)', () => {
  const answerDialog = async (label: string) => {
    const dialog = within(screen.getByTestId('settings.logout.confirm'));
    await fireEvent.press(dialog.getByRole('button', { name: label }));
    await settleApp();
  };

  test('취소하면 그대로, 확정하면 server의 세션도 끝내고 시작 화면으로 갑니다', async () => {
    covers({ exits: ['settings>welcome'] });
    const app = await openSettings();
    await press('settings.row.logout');
    await answerDialog(ko.settingsLogoutConfirmCancel);
    expect(app.server.requestsOf('logout')).toHaveLength(0);
    await press('settings.row.logout');
    await answerDialog(ko.settingsLogoutConfirmLogout);
    expect(app.server.requestsOf('logout')).toHaveLength(1);
    expect(screen.getByTestId('welcome')).toBeTruthy();
  });

  test('하는 동안 모든 줄이 꺼지고, server가 답하지 못해도 로그아웃합니다', async () => {
    let release: () => void = () => undefined;
    await openSettings(undefined, (request) =>
      pathOfRequest(request) === LOGOUT
        ? new Promise((resolve) => {
            release = () => {
              resolve(unavailable());
            };
          })
        : null,
    );
    await press('settings.row.logout');
    await answerDialog(ko.settingsLogoutConfirmLogout);
    for (const line of inside('settings').getAllByTestId(/^settings\.(row\.|ad-free\.label$)/)) {
      expect(line).toBeDisabled();
    }
    release();
    await settleApp();
    expect(screen.getByTestId('welcome')).toBeTruthy();
  });
});
