import { fireEvent, render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { ColorPairSheetBody } from '@/design/components/today/color-pair-sheet-body';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const HIDDEN = { includeHiddenElements: true };
const onEvidence = jest.fn();
const show = (hasEvidence = true) => {
  const section = (name: string, text: string) => ({
    name,
    body: { segments: [{ text }, { text: '용신', term: 'yongsin' }] },
    onEvidence: hasEvidence
      ? () => {
          onEvidence(name);
        }
      : undefined,
  });
  return render(
    <DesignHarness>
      <ColorPairSheetBody
        title="행운 색"
        intro="오늘은 추천 색이 두 개예요"
        sections={[
          {
            element: 'water',
            bodySlotId: 'today.lucky-color.body',
            ...section('검정', '내 사주에는 검정이 맞아요. '),
          },
          {
            element: 'earth',
            bodySlotId: 'today.lucky-color.second.body',
            ...section('노랑', '오늘은 노랑도 어울려요. '),
          },
        ]}
      />
    </DesignHarness>,
  );
};

beforeEach(() => {
  setFontScale(1);
  onEvidence.mockClear();
});

test('제목, 안내, 첫째 색, 구분선, 둘째 색 순서입니다', async () => {
  await show();
  expect(screen.getByRole('header', { name: '행운 색' })).toBeOnTheScreen();
  expect(flatStyle(screen.getByTestId('today.lucky-color.pair.intro'))).toMatchObject({
    color: colors.textSecondary,
    marginTop: 8,
    marginBottom: 12,
  });
  const divider = screen.getByTestId('list-divider');
  expect(flatStyle(divider).marginHorizontal).toBe(0);
  expect(flatStyle(divider.parent as never).marginVertical).toBe(16);
  const [first, second] = screen.getAllByTestId(/^color-pair-section-/);
  expect(within(first as never).getByText('검정')).toBeOnTheScreen();
  expect(within(first as never).getByTestId('today.lucky-color.body')).toBeOnTheScreen();
  expect(within(second as never).getByText('노랑')).toBeOnTheScreen();
  expect(within(second as never).getByTestId('today.lucky-color.second.body')).toBeOnTheScreen();
});

test('구역 머리에 견본 14와 이름, 오른쪽 끝에 그 색의 근거 진입점이 있습니다(V130)', async () => {
  await show();
  expect(
    screen.getAllByTestId('ohaeng-swatch', HIDDEN).map((swatch) => flatStyle(swatch)),
  ).toMatchObject([
    { width: 14, backgroundColor: colors.ohaengWaterSwatch },
    { width: 14, backgroundColor: colors.ohaengEarthSwatch },
  ]);
  for (const name of ['검정', '노랑'])
    await fireEvent.press(screen.getByRole('button', { name: `${name} 근거 보기` }));
  expect(onEvidence.mock.calls).toEqual([['검정'], ['노랑']]);
});

test('근거가 없으면 진입점이 없고, 용어도 누를 수 없는 글자입니다', async () => {
  await show(false);
  expect(screen.queryByRole('button')).toBeNull();
});
