import { fireEvent, screen, within } from 'expo-router/testing-library';
import { captureRef } from 'react-native-view-shot';

import { dailyFixture } from '../support/account-data';
import { advanceTime, flatStyle } from '../support/design-harness';
import { jsonResponse, pathOfRequest } from '../support/fake-server';
import { measureBoxes } from '../support/measure-layout';
import { endFlowTest, KOREAN_DEVICE, prepareFlowTest, press } from '../support/onboarding';
import { openScenario, settleApp } from '../support/scenario-app';

import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';
import { errorMessage } from '@/core/l10n/problem-messages';
import { OFFSCREEN_TIMEOUT_MS } from '@/core/rendering/offscreen-host';
import type { AppEnvironment } from '@/shell/app-environment';

jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn() }));

const { ko } = messagesByLanguage;
const HIDDEN = { includeHiddenElements: true };
const captured = jest.mocked(captureRef);
const sharePng = jest.fn<Promise<void>, [string, string]>();

beforeEach(() => {
  prepareFlowTest();
  measureBoxes({ width: 300, height: 300 });
  captured.mockReset().mockResolvedValue('file:///a.png');
  sharePng.mockReset().mockResolvedValue(undefined);
});
afterEach(endFlowTest);

type Send = NonNullable<AppEnvironment['send']>;

async function openShare(
  answer: (request: Request) => ReturnType<Send> | undefined = () => undefined,
) {
  const app = await openScenario('member', (server) => ({
    device: KOREAN_DEVICE,
    shareSheet: { sharePng },
    send: async (request) => (await answer(request)) ?? server.send(request),
  }));
  await press('today.share');
  return app;
}

const sheet = () => within(screen.getByTestId('share-preview'));
const cta = () => screen.getByTestId('share-preview.cta.share');
const ratio = (name: string) => sheet().getByRole('radio', { name });
const isChosen = (name: string) =>
  (ratio(name).props.accessibilityState as { checked: boolean }).checked;
const canvas = () => flatStyle(sheet().getByTestId('share-image-canvas', HIDDEN));
const pick = async (name: string) => {
  await fireEvent.press(ratio(name));
  await settleApp();
};
const stage = () => screen.queryByTestId('offscreen-stage', HIDDEN);

/** 공유를 누릅니다. 화면 밖 그림의 로고는 아직 읽지 않았습니다. */
const pressShare = () => press('share-preview.cta.share');
const loadLogo = async () => {
  const drawn = stage();
  if (!drawn) throw new Error('화면 밖에 그리지 않았습니다');
  await fireEvent(within(drawn).getByTestId('share-image-logo', HIDDEN), 'load');
  await settleApp();
};
const share = async () => {
  await pressShare();
  await loadLogo();
};
const imageText = (text: string) => sheet().getByText(text, HIDDEN);

test('비율은 스토리, 피드, 정사각이고 처음은 스토리입니다', async () => {
  await openShare();
  const names = sheet()
    .getAllByRole('radio')
    .map(({ props }) => props.accessibilityLabel as string);
  expect(names).toEqual([
    ko.sharePreviewRatioLabelStory,
    ko.sharePreviewRatioLabelFeed,
    ko.sharePreviewRatioLabelSquare,
  ]);
  expect(isChosen(ko.sharePreviewRatioLabelStory)).toBe(true);
  expect(canvas().height).toBe(640);
  expect(cta()).toHaveProp('accessibilityLabel', ko.sharePreviewCtaShare);
});

test('비율을 고르면 미리보기가 바뀝니다', async () => {
  await openShare();
  await pick(ko.sharePreviewRatioLabelFeed);
  expect(isChosen(ko.sharePreviewRatioLabelFeed)).toBe(true);
  expect(canvas().height).toBe(450);
  await pick(ko.sharePreviewRatioLabelSquare);
  expect(canvas().height).toBe(360);
});

test('그림에는 오늘 화면과 같은 날짜, 날의 성격, 총운, 이유, 행운과 앱 이름이 있습니다', async () => {
  await openShare();
  for (const text of ['10월 13일 화요일', ko.dayKindYongsinDay, ko.sharePreviewImageFooter, '초록'])
    expect(imageText(text)).toBeTruthy();
  const { fortune, characterReason } = dailyFixture();
  const plain = ({ segments }: typeof fortune.head.text) =>
    segments.map(({ text }) => text).join('');
  const image = sheet().getByRole('image');
  expect(image).toHaveAccessibilityValue({ text: plain(fortune.head.text) });
  // 총운은 용어 조각으로 시작합니다.
  expect(fortune.head.text.segments[0]?.text).toBe('비겁');
  const reason = within(sheet().getByTestId('share-image-reason', HIDDEN));
  expect(reason.getByLabelText(plain(characterReason.text), HIDDEN)).toBeTruthy();
  expect(sheet().getAllByTestId('lucky-chip', HIDDEN)).toHaveLength(4);
});

test('호칭으로 시작하는 총운은 호칭까지 담습니다', async () => {
  await openShare((request) => {
    if (!pathOfRequest(request).startsWith('/v1/daily/')) return undefined;
    const daily = dailyFixture();
    daily.fortune.head.text = { segments: [{ text: '하늘님, 주변과 손발이 잘 맞는 날이에요.' }] };
    return Promise.resolve(jsonResponse(daily));
  });
  expect(sheet().getByRole('image')).toHaveAccessibilityValue({
    text: '하늘님, 주변과 손발이 잘 맞는 날이에요.',
  });
});

test('시트에 남는 높이가 모자라면 미리보기가 비율을 지키며 줄어듭니다', async () => {
  await openShare();
  expect(flatStyle(screen.getByTestId('share-preview.frame'))).toMatchObject({
    width: (300 * 360) / 640,
    height: 300,
  });
});

test.each([
  [ko.sharePreviewRatioLabelStory, 1920],
  [ko.sharePreviewRatioLabelFeed, 1350],
  [ko.sharePreviewRatioLabelSquare, 1080],
])('%s: 폭 1080, 높이 %i로 한 번 그려 태그라인과 함께 넘깁니다', async (name, height) => {
  await openShare();
  await pick(name);
  await share();
  expect(captured).toHaveBeenCalledTimes(1);
  expect(captured).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ width: 1080, height, sizeUnit: 'px' }),
  );
  expect(sharePng.mock.calls).toEqual([['file:///a.png', ko.sharePreviewImageTagline]]);
  expect(stage()).toBeNull();
});

test('처리하는 동안 버튼과 비율이 잠기고, 끝나면 다시 공유할 수 있습니다', async () => {
  await openShare();
  await fireEvent.press(cta());
  await fireEvent.press(cta());
  await settleApp();
  expect(cta()).toBeDisabled();
  await pick(ko.sharePreviewRatioLabelFeed);
  expect(isChosen(ko.sharePreviewRatioLabelStory)).toBe(true);
  await loadLogo();
  expect(sharePng).toHaveBeenCalledTimes(1);
  expect(cta()).toBeEnabled();
  await share();
  expect(sharePng).toHaveBeenCalledTimes(2);
});

test('OS 공유 시트는 닫을 때까지 기다립니다', async () => {
  let close: () => void = () => undefined;
  sharePng.mockReturnValueOnce(
    new Promise((resolve) => {
      close = resolve;
    }),
  );
  await openShare();
  await share();
  await advanceTime(OFFSCREEN_TIMEOUT_MS * 2);
  expect(cta()).toBeDisabled();
  close();
  await settleApp();
  expect(cta()).toBeEnabled();
});

test('공유하지 못하면 토스트로 알리고 시트는 남습니다', async () => {
  sharePng.mockRejectedValueOnce(new OfflineError());
  const { reporter } = await openShare();
  await share();
  expect(screen.getByText(errorMessage(ko, new OfflineError()))).toBeTruthy();
  expect(cta()).toBeEnabled();
  expect(reporter.errors).toEqual([]);
});

test('그리지 못하면 토스트로 알리고 보고합니다', async () => {
  captured.mockRejectedValueOnce(new TypeError('찍지 못함'));
  const { reporter } = await openShare();
  await share();
  expect(screen.getByText(errorMessage(ko, new UnexpectedError('')))).toBeTruthy();
  expect(reporter.errors.map(({ errorType }) => errorType)).toEqual(['TypeError']);
  expect(sharePng).not.toHaveBeenCalled();
});

test('로고를 읽지 못하면 시간이 다 되어 실패하고, 로고 없는 그림을 내보내지 않습니다', async () => {
  const { reporter } = await openShare();
  await pressShare();
  await advanceTime(OFFSCREEN_TIMEOUT_MS);
  expect(captured).not.toHaveBeenCalled();
  expect(sharePng).not.toHaveBeenCalled();
  expect(screen.getByText(errorMessage(ko, new UnexpectedError('')))).toBeTruthy();
  expect(reporter.errors.map(({ code }) => code)).toEqual(['offscreen.timeout']);
  expect(cta()).toBeEnabled();
});

test('시트를 닫아도 그리던 그림은 공유합니다', async () => {
  await openShare();
  await pressShare();
  await press('sheet-outside');
  expect(screen.queryByTestId('share-preview')).toBeNull();
  await loadLogo();
  expect(sharePng).toHaveBeenCalledTimes(1);
});
