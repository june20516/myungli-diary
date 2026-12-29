import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { flatStyle } from '../../support/design-harness';
import { measureBoxes } from '../../support/measure-layout';

import { FittedLine } from '@/design/text/fitted-line';

const show = () =>
  render(
    <FittedLine>
      <Text>Calendar</Text>
    </FittedLine>,
  );

test('자리보다 길면 폭에 맞춰 줄이고 차지하는 높이도 같은 비율로 줄입니다', async () => {
  measureBoxes({ width: 40, height: 0 }, { width: 80, height: 30 });
  await show();
  expect(flatStyle(screen.getByTestId('fitted-line-room')).marginVertical).toBe(-7.5);
});

test('자리에 들어가면 그대로입니다', async () => {
  measureBoxes({ width: 80, height: 0 }, { width: 40, height: 30 });
  await show();
  expect(flatStyle(screen.getByTestId('fitted-line-room')).marginVertical).toBeCloseTo(0);
});

test('넓게 둔 자리는 누름을 받지 않아 옆 칸을 덮지 않습니다', async () => {
  await show();
  expect(screen.getByTestId('fitted-line-room').props.pointerEvents).toBe('none');
});
