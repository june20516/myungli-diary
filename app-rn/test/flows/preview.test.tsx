import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import {
  endFlowTest,
  FULL_DRAFT,
  goTo,
  KOREAN_DEVICE,
  prepareFlowTest,
  press,
  pressNext,
  problemText,
  savedDraft,
  withDraft,
} from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { OfflineError } from '@/core/api/app-error';
import type { FakeServer } from '@/core/api/fake/fake-server';
import { messagesByLanguage } from '@/core/l10n/messages';
import type { OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';
import type { AppEnvironment } from '@/shell/app-environment';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko, en } = messagesByLanguage;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

async function openPreview(
  scenario = 'new-user',
  draft: OnboardingDraft = FULL_DRAFT,
  change?: (server: FakeServer) => Partial<AppEnvironment>,
) {
  const app = await openScenario(
    scenario,
    (server) => ({ device: KOREAN_DEVICE, ...change?.(server) }),
    withDraft(draft),
  );
  await goTo('preview');
  return app;
}
const pressText = async (text: string) => {
  await fireEvent.press(screen.getByText(text));
  await settleApp();
};

test('날의 성격과 총운을 보이고, 저장하고 계속하기는 login으로 갑니다', async () => {
  covers({ exits: ['preview>login'], decisions: ['D50'] });
  await openPreview();
  expectAppBarTitle('preview', ko.previewBarTitle);
  expect(screen.getByLabelText('용신의 날')).toBeTruthy();
  expect(screen.getByLabelText('별님, 오늘은 정관의 기운이 힘이 되는 날이에요.')).toBeTruthy();
  expect(screen.getByTestId('preview.fortune.body')).toBeTruthy();
  expect(screen.queryByTestId('preview.time-unknown')).toBeNull();
  await press('preview.cta.save');
  expect(screen.getByTestId('login')).toBeTruthy();
});

test('받는 동안 뼈를 보입니다', async () => {
  covers({ states: ['preview:loading'] });
  await openPreview('new-user', FULL_DRAFT, (server) => ({
    send: (request) =>
      request.url.endsWith('/v1/preview') ? new Promise(() => undefined) : server.send(request),
  }));
  expect(screen.getByRole('progressbar')).toBeTruthy();
  expect(screen.getByTestId('preview.cta.save')).toBeEnabled();
});

test('공유는 로그인을 권하고, 로그인을 고르면 login으로 갑니다', async () => {
  await openPreview();
  await pressText(ko.shareLabel);
  expect(screen.getByText(ko.previewShareLoginNotice)).toBeTruthy();
  await pressText(ko.previewShareLoginNoticeCancel);
  expect(screen.queryByText(ko.previewShareLoginNotice)).toBeNull();
  expect(screen.queryByTestId('login')).toBeNull();
  await pressText(ko.shareLabel);
  await pressText(ko.previewShareLoginNoticeConfirm);
  expect(screen.getByTestId('login')).toBeTruthy();
});

test('다시 입력은 채워진 onboard-call로 돌아가고, 같은 입력이면 다시 묻지 않습니다', async () => {
  covers({ exits: ['preview>onboard-call'] });
  const app = await openScenario('new-user', { device: KOREAN_DEVICE }, withDraft());
  await press('welcome.cta.start');
  for (let step = 0; step < 4; step += 1) await pressNext();
  expect(screen.getByTestId('preview')).toBeTruthy();

  await press('preview.cta.restart');
  expect(screen.getByTestId('onboard-call.input.hint').props.value).toBe('별님');
  expect(screen.queryByTestId('onboard-birth')).toBeNull();
  for (let step = 0; step < 4; step += 1) await pressNext();
  expect(screen.getByTestId('preview.fortune.head')).toBeTruthy();
  expect(app.server.requestsOf('createPreview')).toHaveLength(1);

  // 앞 화면은 남아 있어 앱이 닫히지 않습니다.
  await press('preview.cta.restart');
  await back.press();
  await settleApp();
  expect(screen.getByTestId('welcome')).toBeTruthy();
});

test('태어난 시간을 모르면 배너로 알립니다', async () => {
  covers({ states: ['preview:time-unknown'] });
  await openPreview('time-unknown');
  expect(screen.getByTestId('preview.time-unknown')).toBeTruthy();
});

test('연결이 안 되면 알리고, 다시 시도하면 풀이를 보입니다', async () => {
  covers({ states: ['preview:offline'] });
  let isOnline = false;
  await openPreview('new-user', FULL_DRAFT, (server) => ({
    send: (request) =>
      isOnline || !request.url.endsWith('/v1/preview')
        ? server.send(request)
        : Promise.reject(new OfflineError()),
  }));
  expect(screen.getByText(ko.errorOffline)).toBeTruthy();
  isOnline = true;
  await pressText(ko.actionRetry);
  expect(screen.getByTestId('preview.fortune.head')).toBeTruthy();
});

test('입력이 틀렸으면 이유와 다시 입력만 두고, 입력은 그대로입니다', async () => {
  covers({ states: ['preview:error'] });
  const app = await openPreview('preview-invalid');
  expect(screen.getByText(problemText('ko', 'birth.invalid'))).toBeTruthy();
  expect(screen.queryByText(ko.actionRetry)).toBeNull();
  expect(screen.getByTestId('preview.cta.restart')).toBeEnabled();
  expect(await savedDraft(app)).toEqual(FULL_DRAFT);
});

test('입력이 덜 찬 채 열리면 onboard-call에서 마저 받습니다', async () => {
  const app = await openPreview('new-user', { ...FULL_DRAFT, time: null });
  expect(screen.getByTestId('onboard-call')).toBeTruthy();
  expect(app.server.requestsOf('createPreview')).toEqual([]);
});

describe('이 기기에서 이미 봤으면(D117)', () => {
  const rows = () =>
    screen
      .getByTestId('preview.used.input')
      .queryAll(({ props }) => props.accessible === true)
      .map(({ props }) => props.accessibilityLabel as string);

  test('풀이 대신 입력한 정보를 보이고, 버튼은 저장하고 계속하기 하나입니다', async () => {
    covers({ decisions: ['D117'] });
    await openPreview('preview-used');
    expect(screen.getByText(ko.previewUsedNotice)).toBeTruthy();
    expect(rows()).toEqual([
      `${ko.previewUsedInputName}, 별님`,
      `${ko.previewUsedInputBirth}, 양력 1990년 5월 15일`,
      `${ko.previewUsedInputTime}, 오후 2:30`,
      `${ko.previewUsedInputGender}, ${ko.genderFemale}`,
      `${ko.previewUsedInputBirthplace}, ${ko.profileEditBirthplaceKorea}`,
    ]);
    expect(screen.queryByTestId('preview.cta.restart')).toBeNull();
    await press('preview.cta.save');
    expect(screen.getByTestId('login')).toBeTruthy();
  });

  test('음력 윤달, 모르는 시간, 한국 밖 도시도 받은 대로 보입니다', async () => {
    const paris = {
      ...{ id: '2988507', name: 'Paris', country: 'FR', countryName: 'France' },
      ...{ timezone: 'Europe/Paris', longitude: 2.35 },
    };
    const draft: OnboardingDraft = {
      ...FULL_DRAFT,
      calendar: 'lunar',
      date: { year: 1987, month: 2, day: 30 },
      isLeapMonth: true,
      time: { status: 'unknown' },
      city: paris,
    };
    const device = { ...KOREAN_DEVICE, locale: { languageCode: 'en', languageRegionCode: 'US' } };
    await openPreview('preview-used', draft, () => ({ device }));
    expect(rows().slice(1)).toEqual([
      `${en.previewUsedInputBirth}, ${en.previewUsedInputBirthValueLeap({
        calendar: en.calendarLunar,
        date: 'February 30, 1987',
      })}`,
      `${en.previewUsedInputTime}, ${en.timeUnknownLabel}`,
      `${en.previewUsedInputGender}, ${en.genderFemale}`,
      `${en.previewUsedInputBirthplace}, Paris, France`,
    ]);
  });
});
