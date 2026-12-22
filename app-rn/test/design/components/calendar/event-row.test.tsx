import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureWidths } from '../../../support/measure-layout';

import {
  EventListEmpty,
  EventListFailed,
  EventListRow,
  EventListSkeleton,
  EventsPastRow,
  EventSummaryRow,
  EventSummarySkeleton,
} from '@/design/components/calendar/event-row';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (children: ReactNode) => render(<DesignHarness>{children}</DesignHarness>);

beforeEach(() => {
  setFontScale(1);
});

describe('오늘 화면의 요약', () => {
  test('상태, 시각, 제목, 외 N개를 그리고 한 번에 읽습니다', async () => {
    const onPress = jest.fn();
    await show(
      <EventSummaryRow status="next" time="14:00" title="회의" moreCount={2} onPress={onPress} />,
    );
    expect(screen.getByText('다음')).toBeOnTheScreen();
    expect(flatStyle(screen.getByText('14:00'))).toMatchObject({
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    });
    expect(screen.getByText('회의').props.numberOfLines).toBe(1);
    expect(screen.getByText('외 2개')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '다음 14:00 회의, 외 2개' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('상태와 더 있는 일정이 없으면 자리를 비우지 않고, 시각이 없으면 하루 종일입니다', async () => {
    await show(<EventSummaryRow title="회의" />);
    expect(screen.queryByText(/외/)).toBeNull();
    expect(screen.getByLabelText('하루 종일 회의')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  // 잰 폭의 차례: 상태, 시각, 외 N개, 줄 전체. 제목 네 글자(56)와 사이 24를 더해 견줍니다.
  test.each([
    ['들어가면 한 줄', [50, 40, 40, 210], 'row'],
    ['모자라면 두 줄', [50, 40, 40, 209], undefined],
  ] as const)('제목 네 글자 자리까지 %s입니다', async (_, widths, flexDirection) => {
    measureWidths(...widths);
    await show(<EventSummaryRow status="inProgress" time="14:00" title="회의" moreCount={2} />);
    // 시각 → 잰 자리 → 상태와 시각 묶음 → 줄
    const line = screen.getByText('14:00').parent?.parent?.parent;
    expect(line && flatStyle(line).flexDirection).toBe(flexDirection);
  });

  test('모두 지났으면 개수 문장 한 줄입니다', async () => {
    await show(<EventsPastRow sentence="오늘 일정 3개 모두 지났어요" />);
    expect(flatStyle(screen.getByText('오늘 일정 3개 모두 지났어요'))).toMatchObject({
      color: colors.textSecondary,
    });
    expect(screen.getByLabelText('오늘 일정 3개 모두 지났어요')).toBeOnTheScreen();
  });
});

describe('그날 목록', () => {
  const timeColumn = () => flatStyle(screen.getByTestId('event-time'));

  test('시각은 굵은 본문색, 제목은 두 줄까지, 끝에 꺾쇠입니다(V107)', async () => {
    const onPress = jest.fn();
    await show(<EventListRow time="14:00" title="회의" onPress={onPress} />);
    expect(flatStyle(screen.getByText('14:00'))).toMatchObject({
      color: colors.textPrimary,
      fontFamily: 'Pretendard-Bold',
    });
    expect(timeColumn().width).toBe(58);
    expect(screen.getByText('회의').props.numberOfLines).toBe(2);
    expect(screen.getByTestId('icon-caretRight-light', HIDDEN)).toBeOnTheScreen();
    expect(screen.queryByTestId('event-memo')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '14:00 회의' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('시각이 없으면 시각 칸에 종일 꼬리표를 둡니다', async () => {
    await show(<EventListRow title="회의" />);
    expect(screen.getByText('종일')).toBeOnTheScreen();
    expect(screen.getByLabelText('종일 회의')).toBeOnTheScreen();
  });

  test('메모는 한 줄이고, 비어 있으면 그리지 않습니다', async () => {
    await show(<EventListRow time="14:00" title="회의" memo="케이크 찾아가기" />);
    const memo = screen.getByTestId('event-memo');
    expect(memo).toHaveTextContent('케이크 찾아가기');
    expect(memo.props.numberOfLines).toBe(1);
    await screen.unmount();
    await show(<EventListRow time="14:00" title="회의" memo="  " />);
    expect(screen.queryByTestId('event-memo')).toBeNull();
  });

  test('커진 시각이 칸에 들어가지 않으면 줄이지 않고 제목을 다음 줄로 내립니다', async () => {
    measureWidths(50);
    await show(<EventListRow time="14:00" title="회의" />);
    expect(timeColumn().width).toBe(58);
    await screen.unmount();
    measureWidths(51);
    await show(<EventListRow time="14:00" title="회의" />);
    expect(timeColumn().width).toBeUndefined();
  });

  test('없으면 문장만, 받지 못하면 문장과 다시 시도를 둡니다(V85)', async () => {
    await show(<EventListEmpty testID="day-sheet.event.empty" message="이날은 일정이 없어요." />);
    expect(screen.getByTestId('day-sheet.event.empty')).toHaveTextContent('이날은 일정이 없어요.');
    expect(screen.queryByRole('button')).toBeNull();
    await screen.unmount();
    const onRetry = jest.fn();
    await show(
      <EventListFailed
        message="인터넷에 연결되어 있지 않아요."
        retryLabel="다시 시도"
        onRetry={onRetry}
      />,
    );
    expect(flatStyle(screen.getByText('인터넷에 연결되어 있지 않아요.'))).toMatchObject({
      color: colors.textSecondary,
      textAlign: 'center',
    });
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

test('불러오는 중 뼈는 요약 하나, 목록은 두 줄에 둘씩입니다', async () => {
  await show(<EventSummarySkeleton />);
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(1);
  await screen.unmount();
  await show(<EventListSkeleton />);
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(4);
});
