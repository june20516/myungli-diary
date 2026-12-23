import { render, screen, within } from '@testing-library/react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../../support/design-harness';

import {
  OhaengBar,
  OhaengBarSkeleton,
  type OhaengShare,
} from '@/design/components/saju/ohaeng-bar';
import type { ColorScheme } from '@/design/theme/theme';
import { darkColors, lightColors } from '@/design/tokens/gen/tokens';

const share = (name: string, value = 0): OhaengShare => ({ name, value, count: value.toFixed(1) });
const show = (
  { wood, fire, earth, metal, water }: Partial<Record<string, number>>,
  scheme: ColorScheme = 'light',
) =>
  render(
    <DesignHarness scheme={scheme}>
      <OhaengBar
        spoken="목 1, 화 2"
        // 받은 순서를 일부러 섞습니다.
        shares={{
          water: share('수', water),
          wood: share('목', wood),
          metal: share('금', metal),
          fire: share('화', fire),
          earth: share('토', earth),
        }}
      />
    </DesignHarness>,
  );
const segments = () => screen.queryAllByTestId(/^ohaeng-segment-/);

beforeEach(() => {
  setFontScale(1);
});

test.each([
  ['light', lightColors],
  ['dark', darkColors],
] as const)(
  '%s: 목, 화, 토, 금, 수 순서이고 칸마다 1px 테두리가 있습니다',
  async (scheme, colors) => {
    await show({ wood: 1, fire: 1, earth: 1, metal: 1, water: 1 }, scheme);
    expect(segments().map((segment) => flatStyle(segment).backgroundColor)).toEqual([
      colors.ohaengWoodSwatch,
      colors.ohaengFireSwatch,
      colors.ohaengEarthSwatch,
      colors.ohaengMetalSwatch,
      colors.ohaengWaterSwatch,
    ]);
    for (const segment of segments()) {
      // 칸에 테두리를 주면 폭이 비율에서 어긋나므로 위에 겹칩니다.
      expect(flatStyle(segment)).not.toHaveProperty('borderWidth');
      expect(flatStyle(within(segment).getByTestId('ohaeng-border'))).toMatchObject({
        position: 'absolute',
        borderWidth: 1,
        borderColor: colors.swatchBorder,
      });
    }
    expect(
      screen.getAllByTestId(/^ohaeng-legend-/).map(({ props }) => props.testID as string),
    ).toEqual(
      ['wood', 'fire', 'earth', 'metal', 'water'].map((element) => `ohaeng-legend-${element}`),
    );
  },
);

test('칸의 길이는 값에 비례하고 양 끝만 둥급니다', async () => {
  await show({ wood: 1, fire: 3 });
  expect(segments().map((segment) => flatStyle(segment).flexGrow)).toEqual([100, 300]);
  const [first, last] = segments().map(flatStyle);
  expect(first).toMatchObject({ borderStartStartRadius: 5 });
  expect(first).not.toHaveProperty('borderStartEndRadius');
  expect(last).toMatchObject({ borderStartEndRadius: 5 });
});

test('값이 0이면 칸이 없고 범례가 흐립니다', async () => {
  await show({ fire: 2 });
  expect(segments()).toHaveLength(1);
  const faded = screen
    .getAllByTestId(/^ohaeng-legend-/)
    .filter((legend) => flatStyle(legend).opacity === 0.35);
  expect(faded).toHaveLength(4);
  expect(flatStyle(screen.getAllByText('0.0')[0] as never)).toMatchObject({
    color: lightColors.textSecondary,
  });
  expect(flatStyle(screen.getByText('2.0'))).toMatchObject({ color: lightColors.textPrimary });
});

test('그림 하나로 읽습니다', async () => {
  await show({ wood: 1, fire: 2 });
  const image = screen.getByRole('image', { name: '목 1, 화 2' });
  expect(within(image).getByText('목')).toBeOnTheScreen();
});

test('불러오는 중: 막대와 범례 한 줄', async () => {
  await render(
    <DesignHarness>
      <OhaengBarSkeleton />
    </DesignHarness>,
  );
  const [bar, ...legend] = screen.getAllByTestId('skeleton-bone', { includeHiddenElements: true });
  expect(flatStyle(bar as never).height).toBe(10);
  expect(legend).toHaveLength(1);
});
