import { fireEvent, screen, within } from 'expo-router/testing-library';

import { expectAppBarTitle } from '../support/app-bar-title';
import { covers } from '../support/covers';
import { endFlowTest, goTo, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { messagesByLanguage } from '@/core/l10n/messages';
import { BrowserUnavailable, openExternalBrowser } from '@/core/platform/external-browser';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('@/core/platform/external-browser', () => ({
  ...jest.requireActual<object>('@/core/platform/external-browser'),
  openExternalBrowser: jest.fn(),
}));

const { ko } = messagesByLanguage;

let back: ReturnType<typeof prepareFlowTest>;
beforeEach(() => {
  back = prepareFlowTest();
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

describe('오픈소스 라이선스(A61)', () => {
  const openLicense = async (name: string) => {
    await press('legal.row.licenses');
    // 목록은 보이는 것만 그리므로 끝까지 그리게 합니다.
    const list = screen.getByTestId('licenses.list');
    for (let page = 0; screen.queryByLabelText(name) === null && page < 30; page++) {
      await fireEvent(list, 'endReached');
      await fireEvent.scroll(list, {
        nativeEvent: {
          contentOffset: { x: 0, y: page * 600 },
          contentSize: { width: 390, height: 8000 },
          layoutMeasurement: { width: 390, height: 700 },
        },
      });
      await settleApp();
    }
    await fireEvent.press(screen.getByLabelText(name));
    await settleApp();
  };

  test('목록에서 고르면 전문이 열리고, 뒤로 가면 약관 화면입니다', async () => {
    await openLegal();
    await openLicense('@babel/runtime');
    expect(within(screen.getByTestId('license')).getByText(/MIT License/)).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen.getByTestId('licenses')).toBeTruthy();
    await back.press();
    await settleApp();
    expect(screen.getByTestId('legal')).toBeTruthy();
  });
});
