import { render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { calendarDate } from '@/core/clock/calendar-date';
import { DateBlock } from '@/design/components/diary/date-block';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const iljin = { shown: '癸未(계미)일', spoken: '계미일' };
const show = (props: Partial<ComponentProps<typeof DateBlock>> = {}) =>
  render(
    <DesignHarness>
      <DateBlock date={calendarDate(2026, 11, 5)} {...props} />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('일 숫자는 44 굵은 고정폭이고 줄 높이가 글자와 같습니다', async () => {
  await show({ iljin });
  expect(flatStyle(screen.getByText('5', HIDDEN))).toMatchObject({
    fontSize: 44,
    lineHeight: expect.closeTo(44) as number,
    fontFamily: 'Pretendard-Bold',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  });
});

test('옆에 월과 요일, 그 아래 일진을 두고 한자만 한자 글꼴입니다', async () => {
  await show({ iljin });
  expect(flatStyle(screen.getByText('11월 목요일', HIDDEN))).toMatchObject({
    color: colors.textPrimary,
  });
  expect(flatStyle(screen.getByText('癸未(계미)일', HIDDEN))).toMatchObject({
    color: colors.textSecondary,
    fontFamily: 'Pretendard-Medium',
  });
  expect(flatStyle(screen.getByText('癸未', HIDDEN))).toMatchObject({
    fontFamily: 'PretendardJP-Medium',
  });
});

test('일진이 없으면 그 줄만 없고, 불러오는 중이면 뼈 하나입니다', async () => {
  await show();
  expect(screen.getByText('11월 목요일', HIDDEN)).toBeOnTheScreen();
  expect(screen.queryByTestId('skeleton-bone', HIDDEN)).toBeNull();
  await show({ iljin: 'loading' });
  expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(1);
});

test('스크린리더는 머리 하나로 읽고 한자는 읽지 않습니다', async () => {
  await show({ iljin });
  expect(screen.getByRole('heading', { name: '11월 목요일 5, 계미일' })).toBeOnTheScreen();
  expect(screen.queryByText('癸未')).toBeNull();
});
