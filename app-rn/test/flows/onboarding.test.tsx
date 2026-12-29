import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  FULL_DRAFT,
  goTo,
  KOREAN_DEVICE,
  nextButton,
  prepareFlowTest,
  press,
  pressNext,
  pressTwice,
  problemText,
  savedDraft,
  withDraft,
} from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';
import { scrollWheel, wheelValue } from '../support/wheel';

import { OfflineError } from '@/core/api/app-error';
import type { FakeServer } from '@/core/api/fake/fake-server';
import { messagesByLanguage } from '@/core/l10n/messages';
import { EMPTY_DRAFT, type OnboardingDraft } from '@/features/onboarding/model/onboarding-draft';
import type { AppEnvironment } from '@/shell/app-environment';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko, en } = messagesByLanguage;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

const openKorean = (
  scenario = 'new-user',
  draft?: OnboardingDraft,
  change?: (server: FakeServer) => Partial<AppEnvironment>,
) =>
  openScenario(
    scenario,
    (server) => ({ device: KOREAN_DEVICE, ...change?.(server) }),
    draft && withDraft(draft),
  );

const typeHonorific = (text: string) =>
  fireEvent.changeText(screen.getByTestId('onboard-call.input.hint'), text);
const honorific = () => screen.getByTestId('onboard-call.input.hint').props.value as string;

describe('welcome', () => {
  test('시작하기는 onboard-call로, 이미 계정이 있어요는 login으로 갑니다', async () => {
    covers({ exits: ['welcome>onboard-call', 'welcome>login'] });
    await openKorean();
    expect(screen.getByRole('header', { name: ko.welcomeConceptHead })).toBeTruthy();
    await press('welcome.cta.start');
    expect(screen.getByTestId('onboard-call')).toBeTruthy();
    await back.press();
    await settleApp();
    await press('welcome.cta.signin');
    expect(screen.getByTestId('login')).toBeTruthy();
  });

  test('빠르게 두 번 눌러도 화면은 하나만 쌓입니다', async () => {
    await openKorean();
    await pressTwice(screen.getByTestId('welcome.cta.start'));
    await back.press();
    await settleApp();
    expect(screen.getByTestId('welcome')).toBeTruthy();
  });
});

describe('onboard-call', () => {
  test('빈 호칭은 막고, 다음에서 앞뒤 빈칸을 떼어 저장합니다', async () => {
    covers({ exits: ['onboard-call>onboard-birth'], decisions: ['D50'] });
    const app = await openKorean();
    await goTo('onboard-call');
    expectAppBarTitle('onboard-call', ko.onboardCallBarTitle);
    expect(screen.getByLabelText('4단계 중 1단계')).toBeTruthy();
    expect(nextButton()).toBeDisabled();
    await typeHonorific('  ');
    expect(nextButton()).toBeDisabled();
    await typeHonorific(' 별님 ');
    await pressNext();
    expect(screen.getByTestId('onboard-birth')).toBeTruthy();
    expect((await savedDraft(app))?.honorific).toBe('별님');
  });

  test.each([
    ['ko', KOREAN_DEVICE, 10],
    ['en', { ...KOREAN_DEVICE, locale: { languageCode: 'en', languageRegionCode: 'US' } }, 20],
  ])('%s 기기의 상한은 언어를 따릅니다', async (_, device, max) => {
    await openKorean('new-user', undefined, () => ({ device }));
    await goTo('onboard-call');
    await typeHonorific('가'.repeat(30));
    expect(honorific()).toHaveLength(max);
  });

  test('저장해 둔 호칭이 채워져 있습니다', async () => {
    await openKorean('new-user', { ...EMPTY_DRAFT, honorific: '달님' });
    await goTo('onboard-call');
    expect(honorific()).toBe('달님');
  });
});

describe('onboard-birth', () => {
  const YEAR = 'date-picker-year';
  const MONTH = 'date-picker-month';
  const DAY = 'date-picker-day';

  test('고른 날을 저장하고, 뒤로 오면 그대로입니다', async () => {
    covers({ exits: ['onboard-birth>onboard-time'] });
    const app = await openKorean();
    await goTo('onboard-birth');
    expectAppBarTitle('onboard-birth', ko.onboardBirthBarTitle);
    // 1990-03-15에서 두 칸씩 돌려 5월 17일로 갑니다.
    await scrollWheel(MONTH, 4);
    await settleApp();
    await scrollWheel(DAY, 16);
    await settleApp();
    await pressNext();
    expect(screen.getByTestId('onboard-time')).toBeTruthy();
    expect(await savedDraft(app)).toMatchObject({
      calendar: 'solar',
      date: { year: 1990, month: 5, day: 17 },
    });
    await back.press();
    await settleApp();
    expect([wheelValue(MONTH), wheelValue(DAY)]).toEqual(['5월', '17일']);
  });

  const solar = (year: number, month: number, day: number): OnboardingDraft => ({
    ...EMPTY_DRAFT,
    calendar: 'solar',
    date: { year, month, day },
  });

  test('지원 범위 밖이면 이유를 보이고 다음이 꺼집니다', async () => {
    covers({ states: ['onboard-birth:out-of-range'] });
    await openKorean('new-user', solar(1900, 1, 30));
    await goTo('onboard-birth');
    expect(screen.getByLabelText(ko.onboardBirthErrorRange)).toBeTruthy();
    expect(nextButton()).toBeDisabled();
    await scrollWheel(DAY, 30);
    await settleApp();
    expect(screen.queryByLabelText(ko.onboardBirthErrorRange)).toBeNull();
    expect(nextButton()).toBeEnabled();
  });

  test('한국 출생 기준 안내는 한국 기기에서만 보입니다(D29)', async () => {
    await openKorean();
    await goTo('onboard-birth');
    expect(screen.getByText(ko.onboardBirthBasisNote)).toBeTruthy();
    await screen.unmount();
    await openScenario('overseas');
    await goTo('onboard-birth');
    expect(screen.getByText(en.onboardBirthCalendarHint)).toBeTruthy();
    expect(screen.queryByText(en.onboardBirthBasisNote)).toBeNull();
  });

  describe('음력', () => {
    const lunar = (month: number, day: number, year = 2023): OnboardingDraft => ({
      ...solar(year, month, day),
      calendar: 'lunar',
    });

    /** 2023년만 윤2월이 있고 음력 3월 30일은 없는 날입니다. 양력은 꾸민 값입니다. */
    const lunarServer = () => {
      const asked: unknown[] = [];
      const answer = async (request: Request): Promise<Response> => {
        const body = (await request.json()) as {
          date: { year: number; month: number; day: number };
          isLeapMonth: boolean;
        };
        asked.push(body);
        const { year, month, day } = body.date;
        if (month === 3 && day === 30) return problemResponse(422, 'date.invalid');
        const twoDigits = (value: number) => String(value).padStart(2, '0');
        const solarMonth = month + (body.isLeapMonth ? 2 : 1);
        return Response.json({
          solarDate: `${String(year)}-${twoDigits(solarMonth)}-${twoDigits(day)}`,
          monthHasLeap: year === 2023 && month === 2,
        });
      };
      return { asked, answer };
    };

    async function openLunar(draft: OnboardingDraft, answer: (r: Request) => Promise<Response>) {
      const app = await openKorean('new-user', draft, (server) => ({
        send: (request) =>
          request.url.endsWith('/v1/lunar-date') ? answer(request) : server.send(request),
      }));
      await goTo('onboard-birth');
      return app;
    }

    test('양력으로 며칠인지 확인해 보입니다(V31)', async () => {
      const { answer } = lunarServer();
      await openLunar(lunar(5, 10), answer);
      expect(screen.getByText(ko.datePickerSolarConfirm({ date: '2023년 6월 10일' }))).toBeTruthy();
    });

    test('윤달이 있는 달을 보면 윤달 칸이 끼워지고, 다른 달로 넘겨도 남습니다', async () => {
      const { answer } = lunarServer();
      const app = await openLunar(lunar(2, 10), answer);
      await scrollWheel(MONTH, 2);
      await settleApp();
      expect(wheelValue(MONTH)).toBe('윤2월');
      expect(screen.getByText(ko.datePickerSolarConfirm({ date: '2023년 4월 10일' }))).toBeTruthy();
      await scrollWheel(MONTH, 3);
      await settleApp();
      await scrollWheel(MONTH, 2);
      await settleApp();
      expect(wheelValue(MONTH)).toBe('윤2월');
      await pressNext();
      expect(await savedDraft(app)).toMatchObject({
        calendar: 'lunar',
        date: { year: 2023, month: 2, day: 10 },
        isLeapMonth: true,
      });
    });

    test('윤달을 고른 채 그 윤달이 없는 해로 돌리면 평달입니다', async () => {
      const { answer } = lunarServer();
      const app = await openLunar({ ...lunar(2, 10), isLeapMonth: true }, answer);
      expect(wheelValue(MONTH)).toBe('윤2월');
      await scrollWheel(YEAR, 2024 - 1900);
      await settleApp();
      await pressNext();
      expect(await savedDraft(app)).toMatchObject({ isLeapMonth: false });
    });

    test('그 달에 없는 날이면 이유를 보입니다', async () => {
      const { answer } = lunarServer();
      await openLunar(lunar(3, 30), answer);
      expect(screen.getByText(problemText('ko', 'date.invalid'))).toBeTruthy();
    });

    test('연결이 안 되면 이유를 보이고, 다음으로는 갈 수 있습니다', async () => {
      await openLunar(lunar(5, 10), () => Promise.reject(new OfflineError()));
      expect(screen.getByText(ko.errorOffline)).toBeTruthy();
      expect(nextButton()).toBeEnabled();
    });

    test('양력이면 묻지 않습니다', async () => {
      const { asked, answer } = lunarServer();
      await openLunar(solar(2023, 5, 10), answer);
      expect(asked).toEqual([]);
    });

    test('휠을 돌리는 동안은 묻지 않고, 멈추면 한 번 묻습니다', async () => {
      const { asked, answer } = lunarServer();
      await openLunar(lunar(5, 10), answer);
      const before = asked.length;
      await scrollWheel(DAY, 10);
      await advanceTime(200);
      await scrollWheel(DAY, 11);
      await advanceTime(200);
      expect(asked).toHaveLength(before);
      await settleApp();
      // 그 달 1일로 윤달을 보고, 고른 날로 묻습니다.
      expect(asked).toHaveLength(before + 2);
    });
  });
});

describe('onboard-time', () => {
  const birthOnly = { ...EMPTY_DRAFT, calendar: 'solar', date: FULL_DRAFT.date } as const;
  const HOUR = 'time-picker-hour';
  const hourLine = () => screen.queryByTestId('onboard-time.hour.confirm');

  test('어느 시진인지 확인해 보이고, 휠이 멈춘 뒤 한 번만 다시 묻습니다(D58)', async () => {
    covers({ exits: ['onboard-time>onboard-gender'], decisions: ['D58'] });
    const app = await openKorean('new-user', birthOnly);
    await goTo('onboard-time');
    expectAppBarTitle('onboard-time', ko.onboardTimeBarTitle);
    expect(hourLine()).toBeTruthy();
    const asked = () => app.server.requestsOf('getBirthHour');
    expect(asked().map(({ body }) => body)).toMatchObject([{ time: '12:00' }]);

    await scrollWheel(HOUR, 1);
    await advanceTime(300);
    await scrollWheel(HOUR, 2);
    await advanceTime(300);
    expect(asked()).toHaveLength(1);
    expect(hourLine()).toBeTruthy();
    await settleApp();
    expect(asked()).toHaveLength(2);

    // 본 적 있는 시각으로 되돌리면 다시 묻지 않습니다.
    await scrollWheel(HOUR, 0);
    await settleApp();
    expect(asked()).toHaveLength(2);
    await pressNext();
    expect(screen.getByTestId('onboard-gender')).toBeTruthy();
    expect((await savedDraft(app))?.time).toEqual({ status: 'known', value: '12:00' });
  });

  test('새 시진을 받지 못하면 앞의 줄을 둡니다(F-030)', async () => {
    let isOnline = true;
    await openKorean('new-user', birthOnly, (server) => ({
      send: (request) => (isOnline ? server.send(request) : Promise.reject(new OfflineError())),
    }));
    await goTo('onboard-time');
    const before = hourLine();
    isOnline = false;
    await scrollWheel(HOUR, 1);
    await settleApp();
    expect(before).toBeTruthy();
    expect(hourLine()).toBeTruthy();
  });

  test('모름이면 세 기둥으로 본다고 알리고, 값 없이 저장합니다', async () => {
    covers({ states: ['onboard-time:time-unknown'] });
    const app = await openKorean('new-user', birthOnly);
    await goTo('onboard-time');
    await fireEvent.press(screen.getByRole('checkbox'));
    await settleApp();
    expect(screen.getByText(ko.onboardTimeUnknownNote)).toBeTruthy();
    await pressNext();
    expect((await savedDraft(app))?.time).toEqual({ status: 'unknown' });
  });

  test.each(['birth-hour-rate-limited', 'birth-hour-unavailable'])(
    '%s이면 줄 없이 이어 갑니다',
    async (scenario) => {
      await openKorean(scenario, birthOnly);
      await goTo('onboard-time');
      expect(hourLine()).toBeNull();
      await pressNext();
      expect(screen.getByTestId('onboard-gender')).toBeTruthy();
    },
  );

  test('한국 밖 기기는 묻지 않습니다', async () => {
    const app = await openScenario('overseas', {}, withDraft(birthOnly));
    await goTo('onboard-time');
    expect(hourLine()).toBeNull();
    expect(app.server.requestsOf('getBirthHour')).toEqual([]);
  });
});

describe('onboard-gender', () => {
  const pick = async (name = ko.genderFemale) => {
    await fireEvent.press(screen.getByRole('radio', { name }));
    await settleApp();
  };
  const withoutGender = { ...FULL_DRAFT, gender: null };

  test('고르기 전에는 다음이 꺼져 있고, 한국 기기는 preview로 갑니다', async () => {
    covers({ exits: ['onboard-gender>preview'] });
    const app = await openKorean('new-user', withoutGender);
    await goTo('onboard-gender');
    expectAppBarTitle('onboard-gender', ko.onboardGenderBarTitle);
    expect(nextButton()).toBeDisabled();
    await pick();
    await pressNext();
    expect(screen.getByTestId('preview')).toBeTruthy();
    expect((await savedDraft(app))?.gender).toBe('female');
  });

  test('한국 밖 기기는 다섯 단계이고 birthplace로 갑니다', async () => {
    covers({ exits: ['onboard-gender>birthplace'], decisions: ['D29'] });
    await openScenario('overseas', {}, withDraft(withoutGender));
    await goTo('onboard-gender');
    expect(screen.getByLabelText('Step 4 of 5')).toBeTruthy();
    await pick(en.genderFemale);
    await pressNext(en.onboardingNext);
    expect(screen.getByTestId('birthplace')).toBeTruthy();
  });

  test('로그인한 새 계정은 프로필을 저장하고 알림을 묻습니다(D68)', async () => {
    covers({ exits: ['onboard-gender>notify-ask'], decisions: ['D68'] });
    const app = await openKorean('profile-required', withoutGender);
    await goTo('onboard-gender');
    await pick();
    await pressNext();
    expect(app.server.requestsOf('createProfile')).toHaveLength(1);
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
    expect(await savedDraft(app)).toBeNull();
  });
});

describe('프로필 저장이 거절되면', () => {
  /** 프로필 저장만 `answers`를 차례로 답하고, 다 쓰면 fixture가 답합니다. */
  async function openRejected(draft: OnboardingDraft, ...answers: Response[]) {
    return openKorean('profile-required', draft, (server) => ({
      send: (request) => {
        const isCreate = request.method === 'PUT' && request.url.endsWith('/v1/me/profile');
        const answer = isCreate ? answers.shift() : undefined;
        return answer ? Promise.resolve(answer) : server.send(request);
      },
    }));
  }

  test('onboard-call로 돌아가 이유를 토스트로 보이고, 입력은 남습니다', async () => {
    const app = await openRejected(
      { ...FULL_DRAFT, gender: null },
      problemResponse(422, 'birth.invalid'),
    );
    await goTo('onboard-gender');
    await fireEvent.press(screen.getByRole('radio', { name: ko.genderMale }));
    await pressNext();
    expect(screen.getByTestId('onboard-call')).toBeTruthy();
    expect(screen.queryByTestId('onboard-gender')).toBeNull();
    expect(screen.getByLabelText(problemText('ko', 'birth.invalid'))).toBeTruthy();
    expect(honorific()).toBe('별님');
    expect(await savedDraft(app)).toEqual({ ...FULL_DRAFT, gender: 'male' });

    // 다음을 누르면 다시 묻지 않고 바로 저장합니다.
    await pressNext();
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
  });

  test('호칭의 오류는 칸 아래에 보이고, 고치면 사라집니다', async () => {
    await openRejected(FULL_DRAFT, problemResponse(422, 'name.emoji'));
    // 다 받아 둔 입력은 열 때 이어서 저장합니다.
    expect(screen.getByRole('alert', { name: problemText('ko', 'name.emoji') })).toBeTruthy();
    expect(nextButton()).toBeDisabled();
    await typeHonorific('달님');
    await settleApp();
    expect(screen.queryByRole('alert', { name: problemText('ko', 'name.emoji') })).toBeNull();
    await pressNext();
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
  });

  test('이어서 저장하다 다른 오류가 나면 알리고, 다시 누를 수 있습니다', async () => {
    await openRejected(FULL_DRAFT, problemResponse(503, 'service.unavailable'));
    expect(screen.getByTestId('onboard-call')).toBeTruthy();
    expect(screen.getByLabelText(ko.errorServiceUnavailable)).toBeTruthy();
    await pressNext();
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
  });
});
