import { fireEvent, screen } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { endFlowTest, goTo, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';
import { BrowserUnavailable, openExternalBrowser } from '@/core/platform/external-browser';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('@/core/platform/external-browser', () => ({
  ...jest.requireActual<object>('@/core/platform/external-browser'),
  openExternalBrowser: jest.fn(),
}));

const { ko } = messagesByLanguage;

beforeEach(() => {
  prepareFlowTest();
  jest.mocked(openExternalBrowser).mockReset().mockResolvedValue();
});
afterEach(endFlowTest);

async function openLegal() {
  const app = await openScenario('member', { device: KOREAN_DEVICE });
  await goTo('legal');
  return app;
}

test('문서를 화면 언어로 앱 밖 브라우저에서 엽니다', async () => {
  covers({ decisions: ['D80'] });
  const app = await openLegal();
  expectAppBarTitle('legal', ko.legalBarTitle);
  await press('legal.row.terms');
  await press('legal.row.privacy');
  const urls = jest.mocked(openExternalBrowser).mock.calls.map(([url]) => new URL(url));
  expect(urls.map(({ searchParams }) => searchParams.get('lang'))).toEqual(['ko', 'ko']);
  expect(urls[0]?.pathname).not.toBe(urls[1]?.pathname);
  // 주소는 진입 계산이 받은 앱 설정에서 옵니다.
  expect(app.server.requestsOf('getAppConfig')).toHaveLength(1);
});

test('열지 못하면 알리고 보고합니다', async () => {
  jest.mocked(openExternalBrowser).mockRejectedValue(new BrowserUnavailable());
  const { reporter } = await openLegal();
  await press('legal.row.terms');
  expect(screen.getByLabelText(ko.errorUnexpected)).toBeTruthy();
  expect(reporter.errors).toEqual([{ errorType: 'BrowserUnavailable' }]);
});

test('여는 동안 다시 눌러도 한 번만 엽니다', async () => {
  jest.mocked(openExternalBrowser).mockReturnValue(new Promise(() => undefined));
  await openLegal();
  await fireEvent.press(screen.getByTestId('legal.row.terms'));
  await fireEvent.press(screen.getByTestId('legal.row.privacy'));
  expect(openExternalBrowser).toHaveBeenCalledTimes(1);
});
