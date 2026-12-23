import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  ExplainSheetBody,
  type ExplainSheetBodyProps,
} from '@/design/components/depth/explain-sheet-body';
import { koType, lightColors as colors } from '@/design/tokens/gen/tokens';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const HIDDEN = { includeHiddenElements: true };
const text = (value: string) => ({ segments: [{ text: value }] });
const show = (props: Partial<ExplainSheetBodyProps> = {}) =>
  render(
    <DesignHarness>
      <ExplainSheetBody title="식신" {...props} />
    </DesignHarness>,
  );
const MEANING = 'explain-sheet.term.meaning';
const REASON = 'explain-sheet.today.reason';
const gapAbove = (testID: string) =>
  flatStyle(screen.getByTestId(testID).parent as never).marginTop;

beforeEach(() => {
  setFontScale(1);
});

test('제목, 뜻, 오늘 그런 이유 순서이고 간격은 8과 12입니다', async () => {
  await show({
    meaning: text('내가 낸 것이 흐르는 기운'),
    todayReason: text('오늘 월지와 닿아요'),
  });
  expect(screen.getByRole('header', { name: '식신' })).toBeOnTheScreen();
  expect(gapAbove(MEANING)).toBe(8);
  expect(gapAbove(REASON)).toBe(12);
});

test('뜻이 없으면 이유가 제목 바로 아래입니다', async () => {
  await show({ todayReason: text('오늘 월지와 닿아요') });
  expect(screen.queryByTestId(MEANING)).toBeNull();
  expect(gapAbove(REASON)).toBe(8);
});

test('값이 없는 자리는 그리지 않습니다', async () => {
  await show();
  for (const id of [MEANING, REASON, 'explain-sheet.empty-note', 'explain-sheet.hanja'])
    expect(screen.queryByTestId(id)).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('link')).toBeNull();
});

test('한자는 caption.md 크기의 한자 글꼴이고, 제목과 한 번에 읽습니다', async () => {
  await show({ hanja: '食神' });
  expect(screen.getByRole('header', { name: '식신 食神' })).toBeOnTheScreen();
  const { fontSize, fontWeight } = koType.captionMd;
  expect(flatStyle(screen.getByTestId('explain-sheet.hanja'))).toMatchObject({
    fontSize,
    color: colors.textSecondary,
    fontFamily: expect.stringContaining('JP') as string,
  });
  expect(fontWeight).toBe('500');
  // 제목 줄에 들어가지 않으면 한자만 다음 줄로 갑니다.
  expect(flatStyle(screen.getByTestId('explain-sheet.hanja').parent as never)).toMatchObject({
    flexWrap: 'wrap',
    columnGap: 8,
  });
});

test('머리 태그가 있으면 제목과 한자 대신 놓습니다', async () => {
  await show({ hanja: '食神', head: <Text>합</Text> });
  expect(screen.getByRole('header', { name: '식신' })).toHaveTextContent('합');
  expect(screen.queryByText('식신')).toBeNull();
});

test('근거 진입점은 제목 줄에 있고 항목 이름으로 읽습니다', async () => {
  const onEvidence = jest.fn();
  await show({ onEvidence });
  await fireEvent.press(screen.getByRole('button', { name: '식신 근거 보기' }));
  expect(onEvidence).toHaveBeenCalledTimes(1);
});

test('빈 안내가 있으면 제목 아래 12에 두고 근거 진입점은 없습니다(V123)', async () => {
  await show({ emptyNote: '아직 풀이가 없어요', onEvidence: jest.fn() });
  expect(flatStyle(screen.getByTestId('explain-sheet.empty-note'))).toMatchObject({
    marginTop: 12,
    fontSize: koType.bodyUi.fontSize,
    color: colors.textSecondary,
  });
  expect(screen.queryByRole('button')).toBeNull();
});

test('마무리 한 줄은 뜻이 있을 때만, 누를 수 없는 상자로 둡니다(V120)', async () => {
  const weighingNote = '하나만으로 정해지지 않아요';
  await show({ weighingNote });
  expect(screen.queryByTestId('weighing-note')).toBeNull();
  await screen.unmount();

  await show({ weighingNote, meaning: text('뜻이에요') });
  expect(flatStyle(screen.getByTestId('weighing-note'))).toMatchObject({
    ...{ marginTop: 12, padding: 12, gap: 8 },
    backgroundColor: colors.fillSoft,
  });
  expect(screen.getByText(weighingNote)).toBeOnTheScreen();
  expect(screen.getByTestId('icon-check-regular', HIDDEN)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('붙이는 것은 본문 아래 12이고, 준 간격이 있으면 그 간격입니다', async () => {
  const attachment = <Text testID="strip">띠</Text>;
  await show({ body: text('설명'), attachment });
  expect(gapAbove('strip')).toBe(12);
  await screen.unmount();
  await show({ body: text('설명'), attachment, attachmentGap: 20 });
  expect(gapAbove('strip')).toBe(20);
});

test('모아보기 링크는 맨 아래 16입니다', async () => {
  const onPress = jest.fn();
  await show({ diaryLink: { label: '합이 붙은 일기 보기', onPress } });
  const link = screen.getByRole('link', { name: '합이 붙은 일기 보기' });
  expect(flatStyle(link).marginTop).toBe(16);
  await fireEvent.press(link);
  expect(onPress).toHaveBeenCalledTimes(1);
});
