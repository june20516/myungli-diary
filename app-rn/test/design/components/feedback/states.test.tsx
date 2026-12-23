import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';

import { advanceTime, DesignHarness, flatStyle } from '../../../support/design-harness';

import {
  type AppError,
  OfflineError,
  ProblemError,
  TimeoutError,
  UnexpectedError,
} from '@/core/api/app-error';
import { CrashReporterContext } from '@/core/platform/crash-reporter-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { EmptyState } from '@/design/components/feedback/empty-state';
import { ErrorState } from '@/design/components/feedback/error-state';
import { FeedbackHost } from '@/design/components/feedback/feedback-host';
import {
  NoticeBanner,
  noticeIcons,
  type NoticeVariant,
} from '@/design/components/feedback/notice-banner';
import {
  type AsyncState,
  failedWithoutValue,
  ScreenState,
} from '@/design/components/feedback/screen-state';
import { SkeletonTextLines } from '@/design/components/feedback/skeleton';
import { useLoadErrorToast } from '@/design/components/feedback/use-load-error-toast';
import { lightColors } from '@/design/tokens/gen/tokens';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

const HIDDEN = { includeHiddenElements: true };
const OFFLINE_NOTICE = '인터넷에 연결되어 있지 않아 저장해 둔 내용을 보여 드려요.';

const host = (element: ReactElement) => (
  <DesignHarness>
    <FeedbackHost>{element}</FeedbackHost>
  </DesignHarness>
);
const show = (element: ReactElement) => render(host(element));
const problem = (traceId: string) =>
  new ProblemError({ code: 'x', status: 500, fieldErrors: [], traceId });

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

describe('NoticeBanner', () => {
  test('글자를 그대로 읽는 live region이고, 풀리면 자리를 비웁니다', async () => {
    const banner = (present: boolean) =>
      host(
        <NoticeBanner
          variant="draft"
          message="이어 쓸 일기가 있어요"
          present={present}
          testID="x.notice"
        />,
      );
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
    await render(banner(true));
    await advanceTime(400);
    expect(screen.getByTestId('x.notice').props).toMatchObject({
      accessible: true,
      accessibilityLabel: '이어 쓸 일기가 있어요',
      accessibilityLiveRegion: 'polite',
    });
    expect(announce).toHaveBeenCalledWith('이어 쓸 일기가 있어요', { queue: true });
    await screen.rerender(banner(false));
    await advanceTime(300);
    expect(screen.queryByTestId('x.notice')).toBeNull();
  });

  test('시트 안이면 바탕이 fill.soft입니다', async () => {
    for (const inSheet of [false, true]) {
      await show(
        <NoticeBanner variant="notify-denied" message="꺼짐" inSheet={inSheet} testID="banner" />,
      );
      expect(flatStyle(screen.getByTestId('banner')).backgroundColor).toBe(
        inSheet ? lightColors.fillSoft : lightColors.bgSheet,
      );
      await screen.unmount();
    }
  });

  test.each(Object.entries(noticeIcons))('%s의 아이콘은 %s입니다', async (variant, icon) => {
    await show(<NoticeBanner variant={variant as NoticeVariant} message="안내" />);
    expect(screen.getByTestId(`icon-${icon}-light`, HIDDEN)).toBeOnTheScreen();
  });
});

test('EmptyState: 문장과 주 버튼을 보입니다', async () => {
  const onPress = jest.fn();
  await show(
    <EmptyState
      body="아직 쓴 일기가 없어요"
      action={<PrimaryButton label="쓰기" onPress={onPress} />}
    />,
  );
  expect(screen.getByLabelText('아직 쓴 일기가 없어요')).toBeOnTheScreen();
  expect(screen.getByTestId('icon-tray-light', HIDDEN)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: '쓰기' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

describe('ErrorState', () => {
  test.each([
    [new OfflineError(), 'wifiSlash', '인터넷에 연결되어 있지 않아요. 연결을 확인해 주세요.'],
    [new UnexpectedError('x'), 'warningCircle', '문제가 생겼어요. 다시 시도해 주세요.'],
  ])('%s: 아이콘과 문장, 다시 시도', async (error: AppError, icon, sentence) => {
    const onRetry = jest.fn();
    await show(<ErrorState error={error} onRetry={onRetry} />);
    expect(screen.getByTestId(`icon-${icon}-light`, HIDDEN)).toBeOnTheScreen();
    expect(screen.getByRole('alert', { name: sentence })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test('onRetry가 없으면 다시 시도를 그리지 않습니다', async () => {
    await show(<ErrorState error={new TimeoutError()} />);
    expect(screen.queryByText('다시 시도')).toBeNull();
  });

  test('문의 번호는 두 줄까지이고, 길게 누르면 번호만 복사하고 토스트로 알립니다', async () => {
    await show(<ErrorState error={problem('trace-abc')} />);
    const label = screen.getByText('문의 번호 trace-abc');
    // 시험의 글자 배율은 2이고, 한 줄은 31입니다.
    expect(flatStyle(screen.getByTestId('clipped-lines')).maxHeight).toBe(62);
    await fireEvent(label, 'longPress');
    await advanceTime(10);
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('trace-abc');
    expect(screen.getByText('문의 번호를 복사했어요.')).toBeOnTheScreen();
  });

  test('번호가 비어 있으면 보이지 않습니다', async () => {
    await show(<ErrorState error={problem('')} />);
    expect(screen.queryByText(/문의 번호/)).toBeNull();
  });
});

describe('ScreenState', () => {
  const loading: AsyncState<string> = { data: undefined, error: null, isFetching: true };
  const loaded = (data: string, error: Error | null = null, isFetching = false) => ({
    data,
    error,
    isFetching,
  });
  const failed = (error: Error, isFetching = false) => ({ data: undefined, error, isFetching });

  type Props = Partial<Parameters<typeof ScreenState<string>>[0]>;
  const view = (state: AsyncState<string>, props: Props = {}) =>
    host(
      <ScreenState<string>
        state={state}
        onRetry={jest.fn()}
        skeleton={<SkeletonTextLines lines={3} />}
        data={(value) => <Text>{`값:${value}`}</Text>}
        {...props}
      />,
    );
  const part = (name: 'loading' | 'error' | 'empty' | 'data') =>
    screen.queryByTestId(`screen-state.${name}`);

  test('값 없이 받는 중이면 skeleton입니다', async () => {
    await render(view(loading));
    expect(part('loading')).toBeNull();
    await advanceTime(301);
    expect(part('loading')).toBeOnTheScreen();
  });

  test('값이 있으면 값을 보이고, 갱신 중에도 그대로입니다', async () => {
    await render(view(loaded('a')));
    expect(screen.getByText('값:a')).toBeOnTheScreen();
    expect(screen.queryByText(OFFLINE_NOTICE)).toBeNull();
    await screen.rerender(view(loaded('a', null, true)));
    await advanceTime(400);
    expect(screen.getByText('값:a')).toBeOnTheScreen();
    expect(part('loading')).toBeNull();
  });

  describe('값을 그리다 오류가 나면(AQ7-R3)', () => {
    const record = jest.fn();
    const reporter = { record, setUser: jest.fn(), breadcrumb: jest.fn() };
    const drawing = (state: AsyncState<string>, props: Props = {}) => (
      <CrashReporterContext value={reporter}>
        {view(state, {
          data: (value) => {
            if (value === 'broken') throw new TypeError('비밀 일기');
            return <Text>{`값:${value}`}</Text>;
          },
          ...props,
        })}
      </CrashReporterContext>
    );
    beforeEach(() => {
      record.mockClear();
      // React가 잡힌 오류도 콘솔에 적습니다.
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    test('error-state를 보이고, 내용 없이 요약만 보고합니다', async () => {
      await render(drawing(loaded('broken')));
      expect(part('error')).toBeOnTheScreen();
      expect(part('data')).toBeNull();
      expect(record).toHaveBeenCalledTimes(1);
      expect(record).toHaveBeenCalledWith({ errorType: 'TypeError' }, expect.any(String));
      expect(JSON.stringify(record.mock.calls)).not.toContain('비밀 일기');
    });

    test('빈 값인지 보다가 난 오류도 같습니다', async () => {
      const isEmpty = () => {
        throw new TypeError();
      };
      await render(drawing(loaded('a'), { isEmpty }));
      expect(part('error')).toBeOnTheScreen();
    });

    test('새 값이 오면 다시 그립니다', async () => {
      await render(drawing(loaded('broken')));
      await screen.rerender(drawing(loaded('a')));
      expect(screen.getByText('값:a')).toBeOnTheScreen();
    });

    test('다시 시도하면 값을 다시 받습니다', async () => {
      const onRetry = jest.fn();
      await render(drawing(loaded('broken'), { onRetry }));
      await fireEvent.press(screen.getByText('다시 시도'));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  test('값 없는 오류는 error-state이고, 분류되지 않은 오류는 일반 문구입니다', async () => {
    await render(view(failed(new OfflineError())));
    expect(screen.getByTestId('icon-wifiSlash-light', HIDDEN)).toBeOnTheScreen();
    await screen.rerender(view(failed(problem('trace-abc'))));
    expect(screen.getByText('문의 번호 trace-abc')).toBeOnTheScreen();
    await screen.rerender(view(failed(new Error('x'))));
    expect(screen.getByText('문제가 생겼어요. 다시 시도해 주세요.')).toBeOnTheScreen();
  });

  test('오류 뒤 다시 받는 중이면 skeleton입니다', async () => {
    await render(view(failed(new TimeoutError(), true)));
    await advanceTime(301);
    expect(part('loading')).toBeOnTheScreen();
    expect(part('error')).toBeNull();
  });

  test('값이 있는 오프라인은 값과 배너를 함께 보이고, 연결되면 배너만 사라집니다', async () => {
    await render(view(loaded('캐시', new OfflineError())));
    expect(screen.getByText('값:캐시')).toBeOnTheScreen();
    expect(screen.getByText(OFFLINE_NOTICE)).toBeOnTheScreen();
    await screen.rerender(view(loaded('새값')));
    await advanceTime(300);
    expect(screen.getByText('값:새값')).toBeOnTheScreen();
    expect(screen.queryByText(OFFLINE_NOTICE)).toBeNull();
  });

  test('isStale인 값은 오류가 없어도 배너를 보입니다', async () => {
    await render(view(loaded('cache'), { isStale: (value) => value === 'cache' }));
    expect(screen.getByText(OFFLINE_NOTICE)).toBeOnTheScreen();
  });

  test('값이 있는데 난 그 밖의 오류는 오류마다 한 번 알립니다', async () => {
    const onStaleError = jest.fn();
    const first = new TimeoutError();
    await render(view(loaded('a', first), { onStaleError }));
    await screen.rerender(view(loaded('a', first, true), { onStaleError }));
    expect(onStaleError).toHaveBeenCalledTimes(1);
    expect(onStaleError).toHaveBeenLastCalledWith(first);
    await screen.rerender(view(loaded('a', new Error('x')), { onStaleError }));
    expect(onStaleError).toHaveBeenCalledTimes(2);
    expect(onStaleError).toHaveBeenLastCalledWith(expect.any(UnexpectedError));
    await screen.rerender(view(loaded('a', new OfflineError()), { onStaleError }));
    expect(onStaleError).toHaveBeenCalledTimes(2);
    expect(screen.getByText('값:a')).toBeOnTheScreen();
  });

  test('비었으면 기본 문구나 화면이 준 빈 상태입니다', async () => {
    const isEmpty = (value: string) => value === '';
    await render(view(loaded(''), { isEmpty }));
    expect(screen.getByText('아직 보여 드릴 내용이 없어요.')).toBeOnTheScreen();
    await screen.rerender(view(loaded(''), { isEmpty, empty: <Text>따로 준 빈 상태</Text> }));
    expect(screen.getByText('따로 준 빈 상태')).toBeOnTheScreen();
  });

  test('dataWithNotice는 배너를 내용 안에 놓습니다', async () => {
    await render(
      host(
        <ScreenState<string>
          state={loaded('a', new OfflineError())}
          skeleton={null}
          dataWithNotice={(value, notice) => (
            <View testID="list">
              {notice}
              <Text>{value}</Text>
            </View>
          )}
        />,
      ),
    );
    expect(screen.getByTestId('list')).toContainElement(screen.getByText(OFFLINE_NOTICE));
  });

  describe('다시 시도(A126 ①)', () => {
    const retry = () => fireEvent.press(screen.getByText('다시 시도'));

    test('곧바로 다시 실패해도 skeleton이 바로 나오고 300ms 뒤 오류로 돌아옵니다', async () => {
      const onRetry = jest.fn();
      await render(view(failed(new TimeoutError()), { onRetry }));
      await retry();
      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(part('loading')).toBeOnTheScreen();
      await screen.rerender(view(failed(new TimeoutError()), { onRetry }));
      await advanceTime(299);
      expect(part('loading')).toBeOnTheScreen();
      await advanceTime(1);
      expect(part('error')).toBeOnTheScreen();
    });

    test('돌려준 일이 끝날 때까지 skeleton이고, 그 일이 실패해도 풀립니다', async () => {
      let fail: (reason: Error) => void = () => undefined;
      const onRetry = () => new Promise((_, reject) => (fail = reject));
      await render(view(failed(new TimeoutError()), { onRetry }));
      await retry();
      await advanceTime(1000);
      expect(part('loading')).toBeOnTheScreen();
      fail(new Error('실패'));
      await advanceTime(0);
      expect(part('error')).toBeOnTheScreen();
    });

    test('받는 중이면 300ms 뒤에도 붙잡고, 값이 오면 값을 보입니다', async () => {
      await render(view(failed(new TimeoutError())));
      await retry();
      await screen.rerender(view(failed(new TimeoutError(), true)));
      await advanceTime(1000);
      expect(part('loading')).toBeOnTheScreen();
      await screen.rerender(view(loaded('ok')));
      expect(screen.getByText('값:ok')).toBeOnTheScreen();
    });
  });

  test('failedWithoutValue는 값 없이 실패해 끝났을 때만 참입니다', () => {
    const error = new OfflineError();
    expect(failedWithoutValue(failed(error))).toBe(true);
    expect(failedWithoutValue(failed(error, true))).toBe(false);
    expect(failedWithoutValue(loading)).toBe(false);
    expect(failedWithoutValue(loaded('a', error))).toBe(false);
  });
});

test('useLoadErrorToast: 새 오류마다 한 번 토스트로 알리고, 처음부터 있던 오류는 알리지 않습니다', async () => {
  function Screen({ error }: { error: Error | null }) {
    useLoadErrorToast(error);
    return null;
  }
  const OFFLINE = '인터넷에 연결되어 있지 않아요. 연결을 확인해 주세요.';
  const first = new OfflineError();
  await render(host(<Screen error={first} />));
  expect(screen.queryByText(OFFLINE)).toBeNull();

  const second = new OfflineError();
  await screen.rerender(host(<Screen error={second} />));
  await advanceTime(10);
  expect(screen.getByText(OFFLINE)).toBeOnTheScreen();
  await advanceTime(3000);
  await screen.rerender(host(<Screen error={second} />));
  await advanceTime(10);
  expect(screen.queryByText(OFFLINE)).toBeNull();
});
