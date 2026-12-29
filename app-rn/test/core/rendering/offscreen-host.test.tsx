import { act, render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import { PixelRatio, Text } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { flatStyle } from '../../support/design-harness';

import { SdkFailure } from '@/core/platform/crash-reporter';
import {
  type CaptureOffscreen,
  OFFSCREEN_TIMEOUT_MS,
  OffscreenHost,
  useOffscreenCapture,
} from '@/core/rendering/offscreen-host';

jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn() }));
const HIDDEN = { includeHiddenElements: true };
const captured = jest.mocked(captureRef);

let capture: CaptureOffscreen;
function Caller() {
  const captureOffscreen = useOffscreenCapture();
  useEffect(() => {
    capture = captureOffscreen;
  }, [captureOffscreen]);
  return null;
}

/** `name`을 그리게 하고, 다 그렸다고 알리는 함수와 결과를 돌려줍니다. */
async function draw(name: string) {
  let ready: () => void = () => undefined;
  let result!: Promise<string>;
  await act(async () => {
    result = capture({
      ...{ width: 360, height: 640, pixelRatio: 3 },
      render: (onReady) => {
        ready = onReady;
        return <Text>{name}</Text>;
      },
    });
    result.catch(() => undefined);
    await Promise.resolve();
  });
  return {
    result,
    ready: () =>
      act(async () => {
        ready();
        await jest.advanceTimersByTimeAsync(0);
      }),
  };
}
const shown = (name: string) => screen.queryByText(name, HIDDEN);

beforeEach(async () => {
  jest.useFakeTimers();
  captured.mockReset().mockResolvedValue('file:///a.png');
  await render(
    <OffscreenHost>
      <Caller />
    </OffscreenHost>,
  );
});
afterEach(() => {
  jest.useRealTimers();
});

test('다 그려졌다고 알린 뒤에 내보내는 픽셀 크기로 찍고 걷습니다', async () => {
  const { ready, result } = await draw('그림');
  expect(shown('그림')).toBeTruthy();
  expect(captured).not.toHaveBeenCalled();
  await ready();
  await expect(result).resolves.toBe('file:///a.png');
  expect(captured).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ width: 1080, height: 1920, sizeUnit: 'px', format: 'png' }),
  );
  expect(shown('그림')).toBeNull();
});

test('기기의 배율과 상관없이 내보내는 픽셀만큼의 자리에 그립니다', async () => {
  const ratio = jest.spyOn(PixelRatio, 'get').mockReturnValue(2);
  await draw('그림');
  expect(flatStyle(screen.getByTestId('offscreen-stage', HIDDEN))).toMatchObject({
    width: 540,
    height: 960,
  });
  ratio.mockRestore();
});

test('화면 밖 그림은 읽히지 않습니다', async () => {
  await draw('그림');
  expect(screen.queryByText('그림')).toBeNull();
});

test('겹쳐 부르면 앞의 것이 끝난 뒤에 그립니다', async () => {
  const first = await draw('앞');
  const second = await draw('뒤');
  expect(shown('뒤')).toBeNull();
  await first.ready();
  expect(shown('앞')).toBeNull();
  expect(shown('뒤')).toBeTruthy();
  await second.ready();
  await expect(second.result).resolves.toBe('file:///a.png');
});

test('찍지 못해도 다음 것은 그립니다', async () => {
  captured.mockRejectedValueOnce(new Error('찍지 못함'));
  const first = await draw('앞');
  await first.ready();
  await expect(first.result).rejects.toThrow('찍지 못함');
  const second = await draw('뒤');
  await second.ready();
  await expect(second.result).resolves.toBe('file:///a.png');
});

test('다 그려지지 않으면 시간이 다 되어 실패하고, 찍지 않습니다', async () => {
  const { result } = await draw('그림');
  await act(() => jest.advanceTimersByTimeAsync(OFFSCREEN_TIMEOUT_MS));
  await expect(result).rejects.toEqual(new SdkFailure('offscreen.timeout'));
  expect(captured).not.toHaveBeenCalled();
  expect(shown('그림')).toBeNull();
});

test('찍는 일이 끝나지 않아도 시간이 다 되어 실패합니다', async () => {
  captured.mockReturnValueOnce(new Promise(() => undefined));
  const { ready, result } = await draw('그림');
  await ready();
  await act(() => jest.advanceTimersByTimeAsync(OFFSCREEN_TIMEOUT_MS));
  await expect(result).rejects.toEqual(new SdkFailure('offscreen.timeout'));
});
