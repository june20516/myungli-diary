import { readContract } from '../support/contract-files';

import { accountChoice } from '@/design/components/input/account-choice';
import { checkRow } from '@/design/components/input/check-row';
import { segmented } from '@/design/components/input/segmented';
import { textField } from '@/design/components/input/text-field';

type Values = Record<string, unknown>;
interface Component {
  id: string;
  variants?: { id: string; parts: Record<string, Values> }[];
  parts: Record<string, Values>;
  states: Record<string, { parts?: Record<string, Values & { dot?: Values }> }>;
  a11y: Values;
}

const { components } = JSON.parse(readContract('docs/identity/design/components/input.json')) as {
  components: Component[];
};

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const px = (value: number) => ({ value, unit: 'px' });
const spaceToken = (value: number) => `{space.${String(value)}}`;

test('text-field: 칸, 이름, 오류 줄, 지우기, 줄 수', () => {
  const { parts, states, variants = [] } = specOf('text-field');
  expect(parts).toMatchObject({
    container: { height: px(textField.minHeight), paddingX: spaceToken(textField.paddingX) },
    text: { fontSize: px(textField.fontSize) },
    clear: { size: `{size.icon.${String(textField.clear.iconSize)}}` },
    label: { marginBottom: spaceToken(textField.labelGap) },
    errorLine: { marginTop: spaceToken(textField.errorGap) },
  });
  expect(states.error?.parts?.container?.border).toMatchObject({
    width: px(textField.errorBorder),
  });
  const multiline = variants.find(({ id }) => id === 'multiline');
  expect(multiline?.parts.container?.maxLines).toBe(textField.maxLines);
  expect(multiline?.parts.placeholder?.maxLines).toBe(textField.placeholderLines);
});

test('segmented: 트랙 높이와 표시의 여백', () => {
  // 명세의 여백은 1px 테두리까지 잰 값입니다.
  expect(specOf('segmented').parts.track).toMatchObject({
    height: px(segmented.trackHeight),
    padding: spaceToken(segmented.inset + 1),
  });
});

test('check-row: 상자, 여백, 누르는 자리', () => {
  const { parts, variants = [], a11y } = specOf('check-row');
  expect(parts).toMatchObject({
    container: {
      padding: spaceToken(checkRow.cardPadding),
      gap: spaceToken(checkRow.gap),
      marginBottom: spaceToken(checkRow.cardMarginBottom),
    },
    box: { size: px(checkRow.box.size), border: { width: px(checkRow.box.border) } },
  });
  const inline = variants.find(({ id }) => id === 'inline');
  expect(inline?.parts.container?.minHeight).toEqual(px(checkRow.inlineMinHeight));
  expect(a11y.minTarget).toBe(checkRow.minTarget);
});

test('account-choice: 카드와 고름 표시', () => {
  const { parts, states } = specOf('account-choice');
  const { card, mark, pill } = accountChoice;
  expect(parts).toMatchObject({
    group: { gap: spaceToken(accountChoice.gap), count: 2 },
    card: {
      padding: spaceToken(card.padding),
      gap: spaceToken(card.gap),
      border: { width: px(card.border) },
    },
    current: { paddingX: spaceToken(pill.paddingX), gap: spaceToken(pill.gap) },
    mark: {
      size: px(mark.size),
      border: { width: px(mark.border) },
      inset: spaceToken(mark.inset),
    },
  });
  expect(states.selected?.parts?.mark?.dot?.size).toEqual(px(mark.dot));
});
