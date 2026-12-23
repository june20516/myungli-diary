import { fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { inside } from '../support/chart-flow';
import { covers } from '../support/covers';
import { type Answer, openWithNetwork } from '../support/diary-flow';
import { pathOfRequest, problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  goTo,
  prepareFlowTest,
  press,
  pressNext,
  pressTwice,
  problemText,
} from '../support/onboarding';
import { settleApp } from '../support/scenario-app';
import { scrollWheel } from '../support/wheel';

import type { components } from '@/core/api/gen/schema';
import type { ScreenId } from '@/core/ia/ia';
import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

type Schemas = components['schemas'];

const { ko, en } = messagesByLanguage;
const SAVE = 'profile-edit.save';
const PROFILE = '/v1/me/profile';
const FAILED = problemText('ko', 'service.unavailable');

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

/** 나의 사주에서 설정을 거쳐 엽니다. */
async function openProfileEdit(answer?: Answer) {
  const app = await openWithNetwork('member', answer);
  await goTo('settings');
  await press('settings.row.profile-edit');
  return app;
}
type App = Awaited<ReturnType<typeof openProfileEdit>>;

const row = (name: string) => inside('profile-edit').getByTestId(`profile-edit.row.${name}`);
const rowLabel = (name: string) => row(name).props.accessibilityLabel as string;
const unavailable = () => problemResponse(503, 'service.unavailable');

/** 이 화면이 저장한 것 가운데 `field`가 든 것. */
const savedWith = ({ server }: App, field: 'honorific' | 'birth') =>
  server
    .requestsOf('updateProfile')
    .map(({ body }) => body as Partial<Schemas['Profile']>)
    .filter((body) => field in body);

/** 출생 정보나 호칭을 저장하는 요청. 시작할 때 보내는 시간대는 아닙니다. */
const isSave = async (request: Request): Promise<boolean> =>
  request.method === 'PATCH' &&
  pathOfRequest(request) === PROFILE &&
  !('currentTimezone' in ((await request.clone().json()) as object));

function failFirstSave(app: App): void {
  let hasFailed = false;
  app.network.answer = async (request, server) => {
    if (hasFailed || !(await isSave(request))) return server.send(request);
    hasFailed = true;
    return unavailable();
  };
}

/** 수정 모드의 입력 화면은 버튼이 "저장"입니다. */
const submitStep = () => pressNext(ko.onboardingSave);

async function changeGender(): Promise<void> {
  await press('profile-edit.row.gender');
  await fireEvent.press(screen.getByRole('radio', { name: ko.genderMale }));
  await submitStep();
}
/** 15일에서 16일로 바꿉니다. */
async function changeBirthDay(): Promise<void> {
  await press('profile-edit.row.birth');
  await scrollWheel('date-picker-day', 15);
  await settleApp();
  await submitStep();
}
async function changeHonorific(name: string): Promise<void> {
  await press('profile-edit.row.call');
  await fireEvent.changeText(screen.getByTestId('onboard-call.input.hint'), name);
  await submitStep();
}

const dialog = () => within(screen.getByTestId('profile-edit.recalc.confirm'));
const answerDialog = async (label: string) => {
  await fireEvent.press(dialog().getByRole('button', { name: label }));
  await settleApp();
};
const confirm = () => answerDialog(ko.profileEditRecalcConfirmSave);

test('줄마다 지금 값을 보이고, 바꾼 것이 없으면 저장할 수 없습니다', async () => {
  covers({ decisions: ['D36', 'D39'] });
  await openProfileEdit();
  expectAppBarTitle('profile-edit', ko.profileEditBarTitle);
  expect(['call', 'birth', 'time', 'gender', 'birthplace'].map(rowLabel)).toEqual([
    `${ko.onboardCallBarTitle}, 하늘`,
    `${ko.onboardBirthBarTitle}, 양력 1990년 5월 15일`,
    `${ko.onboardTimeBarTitle}, 오후 2:30`,
    `${ko.onboardGenderBarTitle}, ${ko.genderFemale}`,
    `${ko.birthplaceBarTitle}, ${ko.profileEditBirthplaceKorea}`,
  ]);
  expect(screen.getByText(ko.profileEditRecalcNotice)).toBeTruthy();
  expect(screen.getByTestId(SAVE)).toBeDisabled();
});

test('줄을 누르면 지금 값을 담은 입력 화면이 열리고, 그냥 돌아오면 바뀌지 않습니다', async () => {
  covers({
    exits: [
      'profile-edit>onboard-call',
      'profile-edit>onboard-birth',
      'profile-edit>onboard-time',
      'profile-edit>onboard-gender',
      'profile-edit>birthplace',
      'onboard-call>profile-edit',
      'onboard-birth>profile-edit',
      'onboard-time>profile-edit',
      'onboard-gender>profile-edit',
    ],
  });
  const app = await openProfileEdit();
  const steps: [string, ScreenId][] = [
    ['call', 'onboard-call'],
    ['birth', 'onboard-birth'],
    ['time', 'onboard-time'],
    ['gender', 'onboard-gender'],
    ['birthplace', 'birthplace'],
  ];
  for (const [name, screenId] of steps) {
    await pressTwice(row(name));
    expect(screen).toHavePathnameWithParams(`/${screenId}?mode=edit`);
    expect(screen.queryByLabelText(/단계/)).toBeNull();
    if (name === 'call') {
      expect(screen.getByTestId('onboard-call.input.hint')).toHaveProp('value', '하늘');
    }
    if (name === 'gender') {
      expect(screen.getByRole('radio', { name: ko.genderFemale })).toBeChecked();
    }
    await back.press();
    await settleApp();
    expect(screen).toHavePathname('/profile-edit');
  }
  expect(screen.getByTestId(SAVE)).toBeDisabled();
  expect([...savedWith(app, 'birth'), ...savedWith(app, 'honorific')]).toEqual([]);
});

describe('호칭', () => {
  test('묻지 않고 바로 저장하고, 같은 값이면 보내지 않습니다', async () => {
    const app = await openProfileEdit();
    await changeHonorific('달님');
    expect(savedWith(app, 'honorific')).toEqual([{ honorific: '달님' }]);
    expect(rowLabel('call')).toContain('달님');
    expect(screen.getByTestId(SAVE)).toBeDisabled();
    await press('profile-edit.row.call');
    await submitStep();
    expect(savedWith(app, 'honorific')).toHaveLength(1);
  });

  test('저장하지 못하면 토스트로 알리고 이전 값입니다', async () => {
    const app = await openProfileEdit();
    failFirstSave(app);
    await changeHonorific('달님');
    expect(screen.getByText(FAILED)).toBeTruthy();
    expect(rowLabel('call')).toContain('하늘');
  });

  test('저장해도 확인을 기다리는 출생 정보는 남아 있습니다', async () => {
    const app = await openProfileEdit();
    await changeGender();
    await changeHonorific('달님');
    expect(savedWith(app, 'birth')).toEqual([]);
    expect(rowLabel('gender')).toContain(ko.genderMale);
    await press(SAVE);
    await confirm();
    expect(savedWith(app, 'birth')).toHaveLength(1);
    expect(savedWith(app, 'birth')[0]).not.toHaveProperty('honorific');
    expect(savedWith(app, 'honorific')).toHaveLength(1);
  });
});

describe('출생 정보(A6, A62)', () => {
  test('바꾼 것만 확인 창에 보이고, 취소하면 바꾼 값이 남습니다', async () => {
    const app = await openProfileEdit();
    await changeGender();
    await changeBirthDay();
    await press(SAVE);
    expect(
      dialog().getByText(
        ko.profileEditRecalcConfirmBody({
          before: `양력 1990년 5월 15일, ${ko.genderFemale}`,
          after: `양력 1990년 5월 16일, ${ko.genderMale}`,
        }),
      ),
    ).toBeTruthy();
    await answerDialog(ko.profileEditRecalcConfirmCancel);
    expect(savedWith(app, 'birth')).toEqual([]);
    expect(rowLabel('gender')).toContain(ko.genderMale);
    expect(rowLabel('birth')).toContain('16일');
    expect(screen.getByTestId(SAVE)).toBeEnabled();
  });

  test('이전 값으로 되돌리면 저장할 것이 없습니다', async () => {
    await openProfileEdit();
    await changeGender();
    await press('profile-edit.row.gender');
    await fireEvent.press(screen.getByRole('radio', { name: ko.genderFemale }));
    await submitStep();
    expect(screen.getByTestId(SAVE)).toBeDisabled();
  });

  test('저장하면 한 번 보내고, 나의 사주로 가서 사주를 새로 받습니다', async () => {
    const app = await openProfileEdit();
    await changeGender();
    await pressTwice(screen.getByTestId(SAVE));
    const save = dialog().getByRole('button', { name: ko.profileEditRecalcConfirmSave });
    await pressTwice(save);
    const [sent, ...others] = savedWith(app, 'birth');
    expect(others).toEqual([]);
    expect(sent).toEqual({
      birth: expect.objectContaining({
        gender: 'male',
        date: { year: 1990, month: 5, day: 15 },
        time: { status: 'known', value: '14:30' },
        timezone: 'Asia/Seoul',
      }) as object,
    });
    expect(screen).toHavePathname('/my-saju');
    expect(app.network.countOf('/v1/chart')).toBeGreaterThan(0);
    expect(screen.queryByTestId('profile-edit')).toBeNull();
    expect(screen.queryByTestId('settings')).toBeNull();
  });

  test('저장하는 동안 줄과 버튼이 꺼집니다', async () => {
    const app = await openProfileEdit();
    await changeGender();
    let release: () => void = () => undefined;
    app.network.answer = async (request, server) => {
      if (await isSave(request)) {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return server.send(request);
    };
    await press(SAVE);
    await confirm();
    expect(row('gender')).toBeDisabled();
    expect(row('call')).toBeDisabled();
    expect(screen.getByTestId(SAVE)).toBeDisabled();
    release();
    await settleApp();
    expect(screen).toHavePathname('/my-saju');
  });

  test('저장하지 못하면 배너로 알리고, 다시 시도는 묻지 않고 보냅니다', async () => {
    covers({ states: ['profile-edit:error'] });
    const app = await openProfileEdit();
    failFirstSave(app);
    await changeGender();
    await press(SAVE);
    await confirm();
    expect(screen.getByLabelText(FAILED)).toBeTruthy();
    expect(rowLabel('gender')).toContain(ko.genderMale);
    expect(screen.getByRole('button', { name: ko.actionRetry })).toBeTruthy();
    await press(SAVE);
    expect(screen.queryByTestId('profile-edit.recalc.confirm')).toBeNull();
    expect(screen).toHavePathname('/my-saju');
  });

  test('저장하지 못한 뒤 값을 또 바꾸면 배너가 사라지고 다시 묻습니다', async () => {
    const app = await openProfileEdit();
    failFirstSave(app);
    await changeGender();
    await press(SAVE);
    await confirm();
    await changeBirthDay();
    expect(screen.queryByLabelText(FAILED)).toBeNull();
    expect(screen.getByRole('button', { name: ko.onboardingSave })).toBeTruthy();
    await press(SAVE);
    expect(screen.getByTestId('profile-edit.recalc.confirm')).toBeTruthy();
  });

  test('태어난 시간의 시진은 바꾼 생일로 묻습니다(D58)', async () => {
    covers({ decisions: ['D58'] });
    const app = await openProfileEdit();
    await changeBirthDay();
    await press('profile-edit.row.time');
    expect(app.server.requestsOf('getBirthHour').at(-1)?.body).toMatchObject({
      date: { year: 1990, month: 5, day: 16 },
      time: '14:30',
    });
  });
});

describe('프로필 사본이 없으면(#312)', () => {
  test('받아서 엽니다', async () => {
    await openProfileEdit((request) =>
      request.method === 'PATCH' && pathOfRequest(request) === PROFILE ? unavailable() : null,
    );
    expect(rowLabel('call')).toContain('하늘');
  });

  test('받지 못하면 알리고, 줄을 누르면 다시 받기만 합니다', async () => {
    let isFailing = true;
    await openProfileEdit((request) =>
      isFailing && pathOfRequest(request) === PROFILE ? unavailable() : null,
    );
    expect(screen.getByText(FAILED)).toBeTruthy();
    expect(rowLabel('gender')).toBe(ko.onboardGenderBarTitle);
    isFailing = false;
    await press('profile-edit.row.gender');
    expect(rowLabel('gender')).toContain(ko.genderFemale);
    expect(screen).toHavePathname('/profile-edit');
  });
});

test('설정의 출생지 안내에서 고른 도시를 확인하고 저장합니다(D29)', async () => {
  covers({ exits: ['settings>profile-edit', 'birthplace>settings'], decisions: ['D29'] });
  const app = await openWithNetwork('member');
  await goTo('settings');
  await press('settings.row.language');
  await press('settings.language.en');
  await press('settings.language.birthplace-notice.cta');
  // 고르지 않고 돌아가면 설정입니다.
  await back.press();
  await settleApp();
  expect(screen).toHavePathname('/settings');

  await press('settings.row.profile-edit');
  await press('profile-edit.row.birthplace');
  await fireEvent.changeText(screen.getByTestId('birthplace.search.hint'), 'new');
  await settleApp();
  await fireEvent.press(screen.getByRole('button', { name: /^New York City/ }));
  await settleApp();
  expect(rowLabel('birthplace')).toContain('New York City, United States');
  await press(SAVE);
  await answerDialog(en.profileEditRecalcConfirmSave);
  expect(savedWith(app, 'birth')).toEqual([
    {
      birth: expect.objectContaining({
        place: { status: 'city', cityId: '5128581' },
        timezone: 'America/New_York',
      }) as object,
    },
  ]);
});
