import { render, screen } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';
import { measureBoxes } from '../../../support/measure-layout';

import { type LuckLabel, LuckLabelView } from '@/design/components/saju/luck-label';

const onHeight = jest.fn();
const show = (label: LuckLabel, width = 44) =>
  render(
    <DesignHarness>
      <LuckLabelView label={label} width={width} onHeight={onHeight} />
    </DesignHarness>,
  );
/** 낱말 가운데 가장 넓은 폭과 라벨의 높이를 정합니다. */
const measure = (wordWidth: number, height: number) => {
  measureBoxes({ width: wordWidth }, { height });
};
const fontSize = (text: string) => flatStyle(screen.getByLabelText(text)) as { fontSize?: number };

beforeEach(() => {
  setFontScale(1);
  onHeight.mockClear();
});

test('낱말이 칸에 들면 caption.md이고, 넘치면 caption.sm으로 줄입니다', async () => {
  measure(36, 16);
  await show({ text: '정재' });
  expect(fontSize('정재').fontSize).toBe(12);
  await screen.unmount();
  measure(37, 16);
  await show({ text: '월덕귀인' });
  expect(fontSize('월덕귀인').fontSize).toBe(11);
});

test('두 줄까지 가운데로 놓고 말줄임하지 않습니다', async () => {
  measure(30, 32);
  await show({ text: 'Direct Wealth', onPress: () => undefined }, 60);
  expect(flatStyle(screen.getByTestId('clipped-lines')).maxHeight).toBe(32);
  const text = screen.getByLabelText('Direct Wealth');
  expect(text.props.numberOfLines).toBeUndefined();
  expect(flatStyle(text)).toMatchObject({ textAlign: 'center' });
});

test('누를 수 있으면 용어 칩, 아니면 글자입니다', async () => {
  measure(30, 16);
  await show({ text: '비견', onPress: () => undefined });
  expect(screen.getByRole('button', { name: '비견 뜻 보기' })).toBeOnTheScreen();
  await screen.unmount();
  await show({ text: '比肩' });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByTestId('term-chip')).toBeNull();
});

test('라벨의 높이를 알립니다', async () => {
  measure(30, 32);
  await show({ text: '비견' });
  expect(onHeight).toHaveBeenLastCalledWith(32);
});
