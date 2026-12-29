import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ComponentProps, ReactNode } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { calendarDate } from '@/core/clock/calendar-date';
import type { AppLanguage } from '@/core/l10n/messages';
import {
  DiaryEntries,
  DiaryEntriesSkeleton,
  type DiaryEntry,
  DiaryEntryLine,
} from '@/design/components/diary/diary-entries';
import {
  DiaryDayGroup,
  DiaryMonthHeader,
  DiaryRow,
  DiaryRowSkeleton,
} from '@/design/components/diary/diary-row';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const date = calendarDate(2026, 10, 12);
const EXCERPT = '오랜만에 연락이 온 친구와 점심을 먹었다.';
const show = (children: ReactNode, language: AppLanguage = 'ko') =>
  render(<DesignHarness language={language}>{children}</DesignHarness>);

/** 기기 시간대의 시각을 server가 주는 모양으로 바꿉니다. */
const at = (hour: number, minute = 0) => new Date(2026, 9, 12, hour, minute).toISOString();
const entry = (hour: number, excerpt: string, onPress = () => undefined): DiaryEntry => ({
  id: `${String(hour)}-${excerpt}`,
  createdAt: at(hour),
  excerpt,
  onPress,
});
const three = () => [entry(8, '아침'), entry(13, '점심'), entry(22, '밤')];

beforeEach(() => {
  setFontScale(1);
});

describe('한 편인 날', () => {
  const showRow = (props: Partial<ComponentProps<typeof DiaryRow>> = {}) =>
    show(<DiaryRow date={date} excerpt={EXCERPT} onPress={() => undefined} {...props} />);
  const gwiin = { glyph: '天', label: '천을귀인', onPress: () => undefined };

  test('날짜 열은 옅은 도장에 놓인 일 숫자와 요일입니다', async () => {
    await showRow();
    const column = screen.getByTestId('diary-date', HIDDEN);
    expect(flatStyle(column).width).toBe(44);
    const seal = within(column).getByTestId('seal-soft', HIDDEN);
    expect(flatStyle(within(seal).getByText('12', HIDDEN))).toMatchObject({
      fontSize: 18,
      fontFamily: 'Pretendard-SemiBold',
      fontVariant: ['tabular-nums'],
    });
    expect(flatStyle(within(column).getByText('월', HIDDEN))).toMatchObject({
      color: colors.textSecondary,
    });
  });

  test('날의 성격이 없으면 카드는 내용만큼만 넓습니다', async () => {
    const widthOf = async (dayKind?: 'loading') => {
      await showRow({ dayKind });
      const card = screen.getByTestId('diary-card', HIDDEN);
      return card.parent && flatStyle(card.parent).alignItems;
    };
    expect(await widthOf()).toBe('flex-start');
    await screen.unmount();
    expect(await widthOf('loading')).toBeUndefined();
  });

  test('날짜 열의 글자는 1.3배까지만 커집니다', async () => {
    setFontScale(2);
    await showRow();
    expect(flatStyle(screen.getByText('12', HIDDEN))).toMatchObject({ fontSize: 18 * 1.3 });
  });

  test('흐름 줄은 다음 날까지 이어지고 마지막 날에는 없습니다', async () => {
    await showRow();
    expect(flatStyle(screen.getByTestId('diary-rail', HIDDEN))).toMatchObject({
      flex: 1,
      width: 1.5,
      backgroundColor: colors.timelineLine,
    });
    await showRow({ isLast: true });
    expect(screen.queryByTestId('diary-rail', HIDDEN)).toBeNull();
  });

  test('카드는 한 덩어리 버튼으로 읽고, 태그는 추가 동작입니다', async () => {
    const onPress = jest.fn();
    const openKind = jest.fn();
    const openTag = jest.fn();
    await showRow({
      onPress,
      dayKind: { kind: 'yongsin_day', label: '좋은 날', onPress: openKind },
      tags: [{ ...gwiin, onPress: openTag }],
    });
    const card = screen.getByRole('button', {
      name: `10월 12일 월요일, 좋은 날, ${EXCERPT}, 천을귀인`,
    });
    // 카드 안의 숫자, 요일, 태그는 따로 읽지 않습니다.
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(card.props.accessibilityActions).toEqual([
      { name: '좋은 날', label: '좋은 날' },
      { name: '천을귀인', label: '천을귀인' },
    ]);
    await fireEvent(card, 'accessibilityAction', { nativeEvent: { actionName: '천을귀인' } });
    expect([openKind, openTag, onPress].map(({ mock }) => mock.calls.length)).toEqual([0, 1, 0]);
  });

  test('카드와 태그는 따로 눌립니다', async () => {
    const onPress = jest.fn();
    const openTag = jest.fn();
    await showRow({ onPress, tags: [{ ...gwiin, onPress: openTag }] });
    await fireEvent.press(screen.getByText('천을귀인', HIDDEN));
    expect([onPress, openTag].map(({ mock }) => mock.calls.length)).toEqual([0, 1]);
    await fireEvent.press(screen.getByLabelText(EXCERPT, HIDDEN));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('날의 성격과 태그가 없으면 자리와 간격이 없습니다', async () => {
    await showRow();
    expect(screen.queryByTestId('hanja-tag-pill', HIDDEN)).toBeNull();
    expect(screen.queryByTestId('diary-tags', HIDDEN)).toBeNull();
  });

  test('날의 성격을 받는 중이면 태그 크기의 뼈를 둡니다', async () => {
    await showRow({ dayKind: 'loading' });
    expect(flatStyle(screen.getByTestId('skeleton-bone', HIDDEN))).toMatchObject({
      width: 88,
      height: 30,
    });
  });

  test('태그는 받은 순서대로 모두 한 줄에 두고 화살표 없이 밉니다', async () => {
    const labels = ['천을귀인', '합', '도화', '역마', '화개', '공망'];
    await showRow({ tags: labels.map((label) => ({ glyph: '天', label })) });
    const line = screen.getByTestId('diary-tags', HIDDEN);
    expect(line.props.horizontal).toBe(true);
    const items = within(line).getAllByTestId('hanja-tag-pill', HIDDEN);
    expect(items).toHaveLength(labels.length);
    items.forEach((item, index) => {
      expect(item).toHaveTextContent(`天${labels[index] ?? ''}`);
    });
    expect(screen.queryByTestId(/scroll-caret/, HIDDEN)).toBeNull();
  });
});

describe('여러 편인 날', () => {
  const showGroup = (props: Partial<ComponentProps<typeof DiaryDayGroup>> = {}) =>
    show(<DiaryDayGroup date={date} entries={three()} {...props} />);

  test('줄마다 버튼이고 카드는 묶음 이름만 읽습니다', async () => {
    const onPress = jest.fn();
    await showGroup({
      entries: [entry(8, '아침'), entry(13, '점심', onPress)],
      dayKind: { kind: 'yongsin_day', label: '좋은 날' },
    });
    expect(screen.getByLabelText('10월 12일 월요일, 좋은 날')).toBeOnTheScreen();
    expect(screen.queryByLabelText('좋은 날')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(2);
    await fireEvent.press(screen.getByRole('button', { name: '13:00, 점심' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('누를 수 있는 날의 성격은 스스로 읽으므로 묶음 이름에서 뺍니다', async () => {
    await showGroup({
      dayKind: { kind: 'yongsin_day', label: '좋은 날', onPress: () => undefined },
    });
    expect(screen.getByLabelText('10월 12일 월요일')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '좋은 날' })).toBeOnTheScreen();
  });

  test('받은 순서대로 모두 놓고 점선은 사이에만 긋습니다', async () => {
    const entries = [22, 8, 13].map((hour) => entry(hour, '글'));
    await showGroup({ entries });
    const labels = screen
      .getAllByRole('button')
      .map(({ props }) => props.accessibilityLabel as string);
    expect(labels).toEqual(['22:00, 글', '08:00, 글', '13:00, 글']);
    expect(screen.getAllByTestId('diary-entry-divider')).toHaveLength(2);
  });

  test('태그는 한 번만 두고 하나씩 읽습니다', async () => {
    const openTag = jest.fn();
    await showGroup({ tags: [{ glyph: '天', label: '천을귀인', onPress: openTag }] });
    await fireEvent.press(screen.getByRole('button', { name: '천을귀인' }));
    expect(openTag).toHaveBeenCalledTimes(1);
  });
});

describe('일기 한 편의 줄', () => {
  const showLine = (props: Partial<ComponentProps<typeof DiaryEntryLine>> = {}) =>
    show(<DiaryEntryLine createdAt={at(9, 5)} excerpt="글" onPress={() => undefined} {...props} />);

  test.each(['ko', 'en', 'ja'] as const)('%s에서도 시각은 HH:mm입니다', async (language) => {
    await show(
      <DiaryEntryLine createdAt={at(9, 5)} excerpt="글" onPress={() => undefined} />,
      language,
    );
    const time = screen.getByText('09:05');
    expect(time.props.numberOfLines).toBe(1);
    expect(flatStyle(time)).toMatchObject({
      color: colors.textSecondary,
      fontVariant: ['tabular-nums'],
    });
  });

  test('첫 내용 줄만 한 줄로 보이고 읽습니다', async () => {
    await showLine({ excerpt: '\n  \n아침에 쓴 글\n둘째 줄' });
    expect(screen.getByLabelText('아침에 쓴 글').props.numberOfLines).toBe(1);
    expect(screen.getByRole('button', { name: '09:05, 아침에 쓴 글' })).toBeOnTheScreen();
  });

  test('본문이 비면 시각만 읽고 한 줄 자리는 지킵니다', async () => {
    await showLine({ excerpt: '   ' });
    expect(screen.getByRole('button', { name: '09:05' })).toBeOnTheScreen();
    expect(screen.getByText(' ', { exact: true, normalizer: (text) => text })).toBeOnTheScreen();
  });

  test('시각과 미리보기의 기준선을 맞춥니다', async () => {
    await showLine();
    // 12 글자의 기준선은 줄 아래끝에서 5, 14.5 글자는 9 위에 있습니다.
    const below = flatStyle(screen.getByText('09:05')).marginBottom;
    expect(below).toBeGreaterThan(0);
  });

  test('꺾쇠는 가는 16입니다', async () => {
    await showLine();
    expect(screen.getByTestId('icon-caretRight-light', HIDDEN)).toBeOnTheScreen();
  });
});

describe('오늘 화면과 그날 시트의 줄들', () => {
  test('오늘은 카드 안에, 그날 시트는 바탕 없이 놓습니다', async () => {
    await show(<DiaryEntries entries={three()} surface="card" />);
    expect(flatStyle(screen.getByTestId('diary-entries-card'))).toMatchObject({
      backgroundColor: colors.bgSheet,
      marginTop: 12,
      paddingHorizontal: 16,
      paddingVertical: 4,
      borderRadius: 20,
    });
    await show(<DiaryEntries entries={three()} surface="plain" />);
    expect(screen.queryByTestId('diary-entries-card')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  test('비면 바탕도 없습니다', async () => {
    await show(<DiaryEntries entries={[]} surface="card" />);
    expect(screen.queryByTestId('diary-entries-card')).toBeNull();
  });

  test('한 편이면 점선이 없습니다', async () => {
    await show(<DiaryEntries entries={[entry(8, '혼자')]} surface="card" />);
    expect(screen.queryByTestId('diary-entry-divider')).toBeNull();
  });
});

describe('불러오는 중', () => {
  test('하루 자리와 줄 자리에는 글자가 없고 읽지 않습니다', async () => {
    await show(
      <>
        <DiaryRowSkeleton />
        <DiaryEntriesSkeleton surface="card" />
      </>,
    );
    expect(screen.queryByTestId('skeleton-bone')).toBeNull();
    // 하루: 요일, 날의 성격, 미리보기 둘, 태그. 줄: 시각과 미리보기 둘씩.
    expect(screen.getAllByTestId('skeleton-bone', HIDDEN)).toHaveLength(9);
    expect(screen.queryByText(/./, HIDDEN)).toBeNull();
  });
});

test('달 머리는 머리 글자로 읽습니다', async () => {
  await show(<DiaryMonthHeader label="2026년 10월" />);
  expect(screen.getByRole('header', { name: '2026년 10월' })).toBeOnTheScreen();
});
