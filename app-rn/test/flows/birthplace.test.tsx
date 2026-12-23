import { act, fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { advanceTime } from '../support/design-harness';
import { problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  FULL_DRAFT,
  goTo,
  prepareFlowTest,
  press,
  problemText,
  savedDraft,
  withDraft,
} from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { en } = messagesByLanguage;
const FIELD = 'birthplace.search.hint';

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

async function openBirthplace(
  scenario = 'overseas',
  change: Parameters<typeof openScenario>[1] = {},
) {
  const app = await openScenario(scenario, change, withDraft());
  await goTo('birthplace');
  return app;
}
const type = (text: string) => fireEvent.changeText(screen.getByTestId(FIELD), text);
const cityRow = (name: RegExp) => screen.getByRole('button', { name });
const queries = (app: Awaited<ReturnType<typeof openScenario>>) =>
  app.server.requestsOf('listCities').length;

test('소개와 계산 기준 링크, 다섯째 단계이고 아래 버튼이 없습니다', async () => {
  await openBirthplace();
  expectAppBarTitle('birthplace', en.birthplaceBarTitle);
  expect(screen.getByLabelText('Step 5 of 5')).toBeTruthy();
  expect(screen.getByText(en.birthplaceStandardNote)).toBeTruthy();
  expect(screen.queryByRole('button', { name: en.onboardingNext })).toBeNull();
});

test('링크는 calc-basis를 쌓고, 돌아오면 검색어와 결과가 그대로입니다', async () => {
  covers({ exits: ['birthplace>calc-basis'], decisions: ['D71'] });
  await openBirthplace();
  await type('New');
  await settleApp();
  await press('birthplace.standard.link');
  expect(screen.getByTestId('calc-basis')).toBeTruthy();
  await back.press();
  await settleApp();
  expect(screen.getByTestId(FIELD).props.value).toBe('New');
  expect(cityRow(/New York/)).toBeTruthy();
});

test('입력이 300ms 멈춘 뒤 한 번 묻고, 받는 동안 뼈를 보입니다', async () => {
  covers({ states: ['birthplace:loading'] });
  let answer: (() => void) | undefined;
  const app = await openBirthplace('overseas', (server) => ({
    send: async (request) => {
      if (request.url.includes('/cities')) {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
      }
      return server.send(request);
    },
  }));
  await type('Ne');
  await advanceTime(200);
  await type('New');
  await advanceTime(200);
  expect(answer).toBeUndefined();
  await advanceTime(100);
  expect(answer).toBeDefined();
  await advanceTime(300);
  expect(screen.getByRole('progressbar')).toBeTruthy();
  await act(() => {
    answer?.();
  });
  await settleApp();
  expect(cityRow(/New York/)).toBeTruthy();
  expect(queries(app)).toBe(1);
});

test('검색어를 비우면 결과가 사라지고 묻지 않습니다', async () => {
  const app = await openBirthplace();
  await type('New');
  await settleApp();
  await type(' ');
  await settleApp();
  expect(screen.queryByRole('button', { name: /New York/ })).toBeNull();
  expect(queries(app)).toBe(1);
});

test('먼저 보낸 검색의 늦은 응답은 버립니다', async () => {
  const waiting = new Map<string, (cities: string) => void>();
  await openBirthplace('overseas', (server) => ({
    send: (request) => {
      const query = new URL(request.url).searchParams.get('q');
      if (!request.url.includes('/cities') || query === null) return server.send(request);
      return new Promise((resolve) => {
        waiting.set(query, (name) => {
          const city = {
            ...{ id: name, name, country: 'US', countryName: 'United States' },
            ...{ timezone: 'America/New_York', longitude: -74 },
          };
          resolve(Response.json({ items: [city] }));
        });
      });
    },
  }));
  await type('Old');
  await settleApp();
  await type('New');
  await settleApp();
  await act(() => {
    waiting.get('New')?.('Newtown');
  });
  await settleApp();
  await act(() => {
    waiting.get('Old')?.('Oldtown');
  });
  await settleApp();
  expect(cityRow(/Newtown/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Oldtown/ })).toBeNull();
});

test('결과가 없으면 알립니다', async () => {
  covers({ states: ['birthplace:empty'] });
  await openBirthplace('overseas', (server) => ({
    send: (request) =>
      request.url.includes('/cities')
        ? Promise.resolve(Response.json({ items: [] }))
        : server.send(request),
  }));
  await type('zzzz');
  await settleApp();
  expect(screen.getByText(en.birthplaceEmptyBody)).toBeTruthy();
});

test('검색이 실패하면 알리고, 다시 시도는 같은 말로 묻습니다', async () => {
  covers({ states: ['birthplace:error'] });
  const app = await openBirthplace('cities-error');
  await type('New');
  await settleApp();
  expect(screen.getByText(en.errorServiceUnavailable)).toBeTruthy();
  await fireEvent.press(screen.getByText(en.actionRetry));
  await settleApp();
  expect(queries(app)).toBe(2);
});

test('도시를 누르면 담고 바로 preview로 갑니다', async () => {
  covers({ exits: ['birthplace>preview'], decisions: ['D29'] });
  const app = await openBirthplace();
  await type('New');
  await settleApp();
  await fireEvent.press(cityRow(/New York/));
  await settleApp();
  expect(screen.getByTestId('preview')).toBeTruthy();
  expect((await savedDraft(app))?.city?.timezone).toBe('America/New_York');
  expect(app.server.requestsOf('createPreview')[0]?.body).toMatchObject({
    currentTimezone: 'America/New_York',
    birth: { timezone: 'America/New_York', place: { status: 'city' } },
  });
});

describe('로그인한 새 계정', () => {
  /** 프로필 저장은 `answers`를 차례로 답하고, 다 쓰면 fixture가 답합니다. */
  async function openSignedIn(...answers: (Response | Promise<Response>)[]) {
    const app = await openScenario(
      'profile-required',
      (server) => ({
        device: {
          locale: { languageCode: 'en', languageRegionCode: 'US' },
          timezone: () => 'America/New_York',
        },
        send: (request) => {
          const isCreate = request.method === 'PUT' && request.url.endsWith('/v1/me/profile');
          const answer = isCreate ? answers.shift() : undefined;
          return Promise.resolve(answer ?? server.send(request));
        },
      }),
      withDraft(FULL_DRAFT),
    );
    await goTo('birthplace');
    await type('New');
    await settleApp();
    return app;
  }

  test('프로필을 저장하고 알림을 묻습니다', async () => {
    covers({ exits: ['birthplace>notify-ask'] });
    const app = await openSignedIn();
    await fireEvent.press(cityRow(/New York/));
    await settleApp();
    expect(app.server.requestsOf('createProfile')).toHaveLength(1);
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
  });

  test('저장하는 동안 다른 도시와 링크를 받지 않고, 실패하면 오류 줄로 알립니다', async () => {
    let fail: (response: Response) => void = () => undefined;
    const pending = new Promise<Response>((resolve) => {
      fail = resolve;
    });
    await openSignedIn(pending);
    await fireEvent.press(cityRow(/New York/));
    await advanceTime(100);
    await press('birthplace.standard.link');
    expect(screen.queryByTestId('calc-basis')).toBeNull();
    await act(() => {
      fail(problemResponse(503, 'service.unavailable'));
    });
    await settleApp();
    expect(screen.getByRole('alert', { name: en.errorServiceUnavailable })).toBeTruthy();
    await fireEvent.press(cityRow(/New York/));
    await settleApp();
    expect(screen.getByTestId('notify-ask')).toBeTruthy();
  });

  test('거절되면 onboard-call로 돌아가 이유를 보입니다', async () => {
    await openSignedIn(problemResponse(422, 'birth.invalid'));
    await fireEvent.press(cityRow(/New York/));
    await settleApp();
    expect(screen.getByTestId('onboard-call')).toBeTruthy();
    expect(screen.getByLabelText(problemText('en', 'birth.invalid'))).toBeTruthy();
  });
});
