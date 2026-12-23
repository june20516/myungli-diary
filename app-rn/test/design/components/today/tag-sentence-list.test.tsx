import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { TagSentenceList } from '@/design/components/today/tag-sentence-list';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const title = '이 기운에서 나온 오늘 문장';
const emptyText = '오늘은 이 기운으로 정해진 문장이 없어요.';
const link = '천을귀인 태그가 붙은 내 일기 보기';
const items = [
  {
    kindLabel: '총운',
    text: { segments: [{ text: '도와주는 ' }, { text: '귀인', term: 'gwiin' }] },
  },
  { kindLabel: '오늘의 질문', text: { segments: [{ text: '마음에 남은 장면은 무엇인가요?' }] } },
];

const show = (props: Partial<ComponentProps<typeof TagSentenceList>> = {}) =>
  render(
    <DesignHarness>
      <TagSentenceList
        title={title}
        items={items}
        emptyText={emptyText}
        diaryLinkLabel={link}
        onDiaryLink={jest.fn()}
        {...props}
      />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('제목 아래에 이름 칸 52와 문장을 한 줄씩 둡니다', async () => {
  await show();
  expect(flatStyle(screen.getByRole('header', { name: title }))).toMatchObject({
    color: colors.textSecondary,
    marginBottom: 8,
  });
  const labels = screen.getAllByTestId('tag-sentence-label', HIDDEN);
  expect(labels.map((label) => flatStyle(label).width)).toEqual([52, 52]);
  expect(flatStyle(labels[0]?.parent as never)).toMatchObject({ paddingVertical: 12, gap: 8 });
  expect(screen.queryByText(emptyText)).toBeNull();
});

test('구분선은 줄 사이에만 있습니다', async () => {
  await show();
  expect(flatStyle(screen.getByTestId('list-divider')).marginHorizontal).toBe(0);
  await screen.unmount();
  await show({ items: items.slice(0, 1) });
  expect(screen.queryByTestId('list-divider')).toBeNull();
});

test('이름과 문장을 한 번에 읽고, 용어도 누를 수 없습니다', async () => {
  await show();
  expect(screen.getByLabelText('총운, 도와주는 귀인')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

test('문장이 없으면 안내 한 줄과 링크만 있습니다', async () => {
  const onDiaryLink = jest.fn();
  await show({ items: [], onDiaryLink });
  expect(flatStyle(screen.getByText(emptyText))).toMatchObject({ color: colors.textSecondary });
  expect(screen.queryByTestId('tag-sentence-label', HIDDEN)).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: link }));
  expect(onDiaryLink).toHaveBeenCalledTimes(1);
});

test('링크는 44까지 눌리고, 늘어난 만큼 위 간격 16에서 뺍니다', async () => {
  await show();
  const { minHeight, marginTop, gap } = flatStyle(screen.getByRole('link'));
  const textHeight = 18;
  expect({ minHeight, gap }).toEqual({ minHeight: 44, gap: 2 });
  expect(marginTop).toBe(16 - (44 - textHeight) / 2);
});
