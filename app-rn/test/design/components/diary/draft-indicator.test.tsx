import { render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import { DraftIndicator } from '@/design/components/diary/draft-indicator';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const show = (props: ComponentProps<typeof DraftIndicator>) =>
  render(
    <DesignHarness>
      <DraftIndicator {...props} />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('글자 수는 상태 글자 뒤에 고정폭으로 그리고 읽지 않습니다', async () => {
  await show({ state: 'local', label: '임시 저장됨', length: 1234 });
  expect(flatStyle(screen.getByText('1234자'))).toMatchObject({
    color: colors.textSecondary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  });
  expect(screen.getByRole('status', { name: '임시 저장됨' })).toBeOnTheScreen();
});

test('글자 수가 없으면 그리지 않습니다', async () => {
  await show({ state: 'saved', label: '저장됨' });
  expect(screen.queryByText(/\d자/)).toBeNull();
});

test('좁으면 상태 글자만 줄어 말줄임하고 글자 수는 지킵니다', async () => {
  await show({ state: 'local', label: 'Draft saved on this device only', length: 10000 });
  const label = screen.getByText('Draft saved on this device only');
  expect(label.props.numberOfLines).toBe(1);
  expect(flatStyle(label).flexShrink).toBe(1);
  expect(flatStyle(screen.getByText('10000자')).flexShrink).toBeUndefined();
});

test.each([
  ['local', 'icon-cloud-light', 0],
  ['saving', undefined, 1],
  ['saved', 'icon-check-light', 0],
] as const)('%s 상태의 앞자리', async (state, icon, dots) => {
  await show({ state, label: '상태' });
  expect(
    screen.queryAllByTestId(/^icon-/, HIDDEN).map(({ props }) => props.testID as string),
  ).toEqual(icon ? [icon] : []);
  expect(screen.queryAllByTestId('breathing-dots', HIDDEN)).toHaveLength(dots);
});
