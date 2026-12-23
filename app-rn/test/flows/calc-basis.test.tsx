import { screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { problemResponse } from '../support/fake-server';
import {
  endFlowTest,
  FULL_DRAFT,
  goTo,
  KOREAN_DEVICE,
  prepareFlowTest,
  withDraft,
} from '../support/onboarding';
import { openScenario } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

const { ko } = messagesByLanguage;
const LONGITUDE = 'calc-basis.longitude.body';

beforeEach(prepareFlowTest);
afterEach(endFlowTest);

test('로그인 전에는 온보딩 입력으로 경도 보정을 설명합니다', async () => {
  await openScenario('new-user', { device: KOREAN_DEVICE }, withDraft());
  await goTo('calc-basis');
  expectAppBarTitle('calc-basis', ko.calcBasisBarTitle);
  expect(screen.getByTestId(LONGITUDE)).toHaveTextContent(/127\.5/);
});

test('생일을 아직 받지 않았으면 경도 문단이 없습니다', async () => {
  const draft = { ...FULL_DRAFT, date: null };
  await openScenario('new-user', { device: KOREAN_DEVICE }, withDraft(draft));
  await goTo('calc-basis');
  expect(screen.getByTestId('calc-basis.lunar.body')).toBeTruthy();
  expect(screen.queryByTestId(LONGITUDE)).toBeNull();
});

test('음력을 바꾸지 못하면 문단만 빠지고 보고하지 않습니다', async () => {
  const { reporter } = await openScenario(
    'new-user',
    (server) => ({
      device: KOREAN_DEVICE,
      send: (request) =>
        request.url.endsWith('/v1/lunar-date')
          ? Promise.resolve(problemResponse(503, 'service.unavailable'))
          : server.send(request),
    }),
    withDraft({ ...FULL_DRAFT, calendar: 'lunar' }),
  );
  await goTo('calc-basis');
  expect(screen.queryByTestId(LONGITUDE)).toBeNull();
  expect(reporter.errors).toEqual([]);
});
