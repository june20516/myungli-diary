import { render, screen, within } from '@testing-library/react-native';

import { glossaryFixture } from '../../support/account-data';
import { DesignHarness, setFontScale } from '../../support/design-harness';

import { messagesByLanguage } from '@/core/l10n/messages';
import { ColorRuleSheet } from '@/features/calendar/presentation/color-rule-sheet';
import { GlossaryNames } from '@/features/glossary/model/glossary-names';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const { ko } = messagesByLanguage;
const HIDDEN = { includeHiddenElements: true };
const { values } = glossaryFixture();
const names = new GlossaryNames({ values });

const reported = jest.fn();
beforeEach(() => {
  reported.mockClear();
  setFontScale(1);
});

const sheetOf = (given: GlossaryNames | undefined) => (
  <DesignHarness>
    <ColorRuleSheet names={given} onDictionaryGaps={reported} />
  </DesignHarness>
);
const rows = () => screen.getAllByTestId('score-row');

test('제목과 설명, 점수가 큰 순서의 일곱 줄을 보입니다(A116)', async () => {
  await render(sheetOf(names));
  expect(screen.getByRole('header')).toHaveTextContent(ko.colorRuleSheetSheetTitle);
  expect(screen.getByTestId('color-rule-sheet.rule.body')).toBeTruthy();
  const dots = rows().map((row) => within(row).getAllByTestId('score-dot', HIDDEN).length);
  expect(dots).toEqual([2, 2, 1, 1, 2, 1, 1]);
  expect(reported).toHaveBeenCalledWith([]);
});

test('태그는 누를 수 없습니다', async () => {
  await render(sheetOf(names));
  expect(screen.queryAllByRole('button')).toEqual([]);
});

test('사전에 없는 항목은 줄을 빼고 보고합니다(A112)', async () => {
  const { hyeong: _, ...scoreItems } = values.score_item ?? {};
  await render(sheetOf(new GlossaryNames({ values: { ...values, score_item: scoreItems } })));
  expect(rows()).toHaveLength(6);
  expect(reported).toHaveBeenCalledWith(['score_item.hyeong']);
});

test('사전을 받기 전에는 일곱 줄의 자리만 지키고, 읽지도 보고하지도 않습니다', async () => {
  const { rerender } = await render(sheetOf(undefined));
  expect(screen.queryAllByTestId('score-row')).toEqual([]);
  expect(screen.getAllByTestId('score-row', HIDDEN)).toHaveLength(7);
  expect(reported).not.toHaveBeenCalled();
  await rerender(sheetOf(names));
  expect(screen.queryByTestId('color-rule-sheet.waiting', HIDDEN)).toBeNull();
  expect(rows()).toHaveLength(7);
});
