import { render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import type { AppLanguage } from '@/core/l10n/messages';
import {
  type SajuPillar,
  SajuPillars,
  SajuPillarsSkeleton,
} from '@/design/components/saju/saju-pillars';
import { lightColors as colors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };

const pillar = (name: string): SajuPillar => ({
  spoken: `${name} 라벨`,
  stem: { element: 'metal', hanja: '庚', reading: '경' },
  branch: { element: 'earth', hanja: '辰', reading: '진' },
  stemLabel: <Text>{`${name}-위`}</Text>,
  branchLabel: <Text>{`${name}-아래`}</Text>,
});
const show = (hour: SajuPillar = pillar('시주'), language: AppLanguage = 'ko') =>
  render(
    <DesignHarness language={language}>
      <SajuPillars
        pillars={{ hour, day: pillar('일주'), month: pillar('월주'), year: pillar('연주') }}
      />
    </DesignHarness>,
  );

beforeEach(() => {
  setFontScale(1);
});

test('시, 일, 월, 연 순서이고 천간 위와 지지 아래에 라벨이 있습니다', async () => {
  await show();
  const columns = screen.getAllByTestId(/^pillar-/);
  expect(columns.map(({ props }) => props.testID as string)).toEqual([
    'pillar-hour',
    'pillar-day',
    'pillar-month',
    'pillar-year',
  ]);
  const texts = within(columns[0] as never).getAllByText(/./, HIDDEN);
  expect(texts.map(({ props }) => props.children as unknown).flat()).toEqual(
    expect.arrayContaining(['시주-위', '시주-아래']),
  );
});

test('일간 칸에만 2px 테두리와 "나" 꼬리표가 있습니다', async () => {
  await show();
  const border = screen.getByTestId('day-master-border');
  expect(flatStyle(border)).toMatchObject({ borderWidth: 2, borderColor: colors.actionPrimary });
  const day = within(screen.getByTestId('pillar-day'));
  expect(day.getByTestId('day-master-border')).toBe(border);
  expect(screen.getAllByTestId('me-tag', HIDDEN)).toHaveLength(1);
});

test('꼬리표는 오른쪽 위에 붙어 기둥 폭까지 한 줄입니다(V53)', async () => {
  await show(undefined, 'ja');
  const tag = screen.getByTestId('me-tag', HIDDEN);
  expect(flatStyle(tag.parent as never)).toMatchObject({
    top: -8,
    right: -6,
    width: '100%',
    alignItems: 'flex-end',
  });
  expect(screen.getByText('わたし', HIDDEN).props.numberOfLines).toBe(1);
});

test('태어난 시간을 모르면 시주는 점선 빈 칸 둘입니다', async () => {
  await show({ spoken: '시주' });
  const hour = within(screen.getByTestId('pillar-hour'));
  expect(hour.getAllByTestId('ohaeng-cell-empty', HIDDEN)).toHaveLength(2);
  expect(screen.getAllByTestId('ohaeng-cell', HIDDEN)).toHaveLength(6);
});

test('표 이름과 기둥마다의 글을 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('원국표')).toBeOnTheScreen();
  for (const name of ['시주', '일주', '월주', '연주']) {
    expect(screen.getByLabelText(`${name} 라벨`)).toBeOnTheScreen();
    expect(screen.queryByText(name)).toBeNull();
  }
});

test.each([1, 1.3, 2])('배율 %s: 뼈의 기둥 이름이 표와 같고 1.3배에서 멈춥니다', async (scale) => {
  setFontScale(scale);
  await show();
  const real = flatStyle(screen.getByText('시주', HIDDEN));
  await screen.unmount();
  await render(
    <DesignHarness>
      <SajuPillarsSkeleton />
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByText('시주'))).toEqual(real);
  expect(real).toMatchObject({ fontSize: 12 * Math.min(scale, 1.3) });
  const bones = screen.getAllByTestId('skeleton-bone', HIDDEN);
  expect(bones.map((bone) => flatStyle(bone).height)).toEqual(Array(8).fill(66));
});
