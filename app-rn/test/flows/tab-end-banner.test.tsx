import { act, screen } from 'expo-router/testing-library';

import { covers } from '../support/covers';
import { endFlowTest, goTo, prepareFlowTest } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { noAds } from '@/dev/dev-ads';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
});
afterEach(endFlowTest);

const HIDDEN = { includeHiddenElements: true };
const banner = () => screen.queryByTestId('ad-banner', HIDDEN);
const loadedBanner = () => screen.queryByTestId('dev-banner', HIDDEN);

test('탭 첫 화면의 배너는 다른 화면을 열면 떼고, 돌아오면 새로 불러옵니다(D53)', async () => {
  covers({ decisions: ['D53'] });
  await openScenario('member');
  expect(loadedBanner()).toBeTruthy();

  await goTo('settings');
  expect(banner()).toBeNull();

  await act(async () => {
    await back.press();
  });
  await settleApp();
  expect(loadedBanner()).toBeTruthy();
});

test('광고 제거 기간이면 배너가 없습니다', async () => {
  await openScenario('ad-free-active');
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(banner()).toBeNull();
});

test('볼 광고가 없으면 자리도 없습니다', async () => {
  await openScenario('member', { createAds: () => noAds });
  expect(screen.getByTestId('today')).toBeTruthy();
  expect(loadedBanner()).toBeNull();
});
