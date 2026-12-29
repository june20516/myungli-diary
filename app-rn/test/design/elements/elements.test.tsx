import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { type TextStyle, View } from 'react-native';

import { DesignHarness, flatStyle, setFontScale } from '../../support/design-harness';

import { AppIcon, FilledIcon, iconSizeBeside, iconWeightBeside } from '@/design/elements/app-icon';
import { iconNames } from '@/design/elements/icon-names';
import { icons } from '@/design/elements/icons';
import { LockVeil, lockVeilLines, lockVeilPlaceholders } from '@/design/elements/lock-veil';
import {
  EmptyOhaengCell,
  OhaengCell,
  ohaengCellSizes,
  OhaengSwatch,
  StemChip,
} from '@/design/elements/ohaeng';
import { Seal, sealContentColors, sealSizes } from '@/design/elements/seal';
import { ShrinkToFit } from '@/design/elements/shrink-to-fit';
import { SkeletonBone } from '@/design/elements/skeleton-bone';
import { HighlightCurrent, ListDivider } from '@/design/elements/surfaces';
import { MeTag, StatusTag } from '@/design/elements/tags';
import { UnlockMarkRule, UnlockMarkTitle } from '@/design/elements/unlock-mark';
import { AppText, INVISIBLE_TEXT } from '@/design/text/app-text';
import { ohaengColorsOf } from '@/design/theme/ohaeng-colors';
import { iconSizes, koType, lightColors } from '@/design/tokens/gen/tokens';

const show = (element: ReactElement, language: 'ko' | 'en' | 'ja' = 'ko') =>
  render(<DesignHarness language={language}>{element}</DesignHarness>);

/** 스크린리더에서 빠진 요소까지 찾습니다. */
const HIDDEN = { includeHiddenElements: true };
const byId = (testID: string) => screen.getByTestId(testID, HIDDEN);
const byText = (text: string) => screen.getByText(text, HIDDEN);

beforeEach(() => {
  setFontScale(1);
});

describe('AppIcon', () => {
  test('불러오는 아이콘이 이름 목록과 같습니다', () => {
    expect(Object.keys(icons)).toEqual([...iconNames]);
  });

  test('글자 크기 구간마다 16, 20, 24, 28을 고릅니다', () => {
    const sizes = [14, 14.5, 15, 18, 18.5, 19, 22, 22.5, 23].map(iconSizeBeside);
    expect(sizes).toEqual([16, 20, 20, 20, 24, 24, 24, 28, 28]);
    expect(Object.values(iconSizes)).toEqual([16, 20, 24, 28]);
  });

  test('400과 500 글자 옆은 light, 600부터는 regular입니다', () => {
    expect((['400', '500', '600', '700'] as const).map(iconWeightBeside)).toEqual([
      'light',
      'light',
      'regular',
      'regular',
    ]);
  });

  test.each([
    { scalesWithText: false, expected: 20 },
    { scalesWithText: true, expected: 40 },
    { scalesWithText: { max: 1.3 }, expected: 26 },
  ])('글자 배율 2에서의 크기: $scalesWithText', async ({ scalesWithText, expected }) => {
    setFontScale(2);
    await show(<AppIcon name="heart" size={20} scalesWithText={scalesWithText} testID="icon" />);
    expect(flatStyle(byId('icon'))).toMatchObject({ width: expected, height: expected });
  });

  test('이름이 없으면 꾸밈이라 읽지 않고, 있으면 그림으로 읽습니다', async () => {
    await show(<FilledIcon name="warningCircle" />);
    expect(screen.queryByTestId('icon-warningCircle-fill')).toBeNull();

    await screen.unmount();
    await show(<AppIcon name="heart" accessibilityLabel="좋아요" />);
    expect(screen.getByRole('image', { name: '좋아요' })).toBeOnTheScreen();
  });
});

describe('Seal', () => {
  test('크기는 26, 34, 52, 64이고 내용은 가운데에 놓입니다', async () => {
    expect(Object.values(sealSizes)).toEqual([26, 34, 52, 64]);
    await show(
      <Seal size="paper">
        <AppText type="labelLg">13</AppText>
      </Seal>,
    );
    expect(flatStyle(byId('seal-fill'))).toMatchObject({
      width: 64,
      height: 64,
      alignItems: 'center',
      justifyContent: 'center',
    });
  });

  test('채운 도장의 날짜는 새기고 아이콘은 얹으며, 나머지는 본문색입니다', () => {
    expect(sealContentColors(lightColors, 'fill')).toEqual({
      text: lightColors.sealKnock,
      icon: lightColors.actionOnPrimary,
    });
    expect(sealContentColors(lightColors, 'soft')).toEqual({
      text: lightColors.textPrimary,
      icon: lightColors.textPrimary,
    });
  });

  test.each([
    ['도장보다 넓으면 줄입니다', { width: 128, height: 40 }, 0.5],
    ['들어가면 키우지 않습니다', { width: 40, height: 20 }, 1],
  ])('안의 글이 %s', async (_name, layout, scale) => {
    await render(
      <ShrinkToFit side={64}>
        <View />
      </ShrinkToFit>,
    );
    const content = screen.getByTestId('shrink-to-fit');
    await fireEvent(content, 'layout', { nativeEvent: { layout } });
    expect(flatStyle(content)).toHaveProperty('transform', [{ scale }]);
  });
});

describe('오행 칸', () => {
  test('오행 색으로 칠하고, 금과 수에만 1dp 테두리를 둡니다', async () => {
    await show(<OhaengCell element="water" hanja="壬" reading="임" />);
    const water = ohaengColorsOf(lightColors, 'water');
    expect(flatStyle(byId('ohaeng-cell'))).toMatchObject({
      height: 66,
      backgroundColor: water.bg,
      borderWidth: 1,
      borderColor: water.border,
    });
    expect(screen.getByText('임', HIDDEN)).toBeOnTheScreen();

    await screen.unmount();
    await show(<OhaengCell element="fire" hanja="丙" reading="병" size="small" />);
    expect(flatStyle(byId('ohaeng-cell'))).toMatchObject({ width: 40, height: 40 });
    expect(flatStyle(byId('ohaeng-cell'))).not.toHaveProperty('borderWidth');
    expect(screen.queryByText('병', HIDDEN)).toBeNull();
  });

  test('글자 배율 2에서도 칸과 글자는 1.3배에서 멈춥니다', async () => {
    setFontScale(2);
    await show(<OhaengCell element="wood" hanja="甲" size="small" />);
    expect(flatStyle(byId('ohaeng-cell'))).toMatchObject({ width: 52, height: 52 });
    const { fontSize } = flatStyle(screen.getByText('甲', HIDDEN)) as TextStyle;
    expect(fontSize).toBeCloseTo(ohaengCellSizes.small.hanja * 1.3);

    await screen.unmount();
    await show(<EmptyOhaengCell />);
    expect(flatStyle(byId('ohaeng-cell-empty')).height).toBeCloseTo(85.8);
  });

  test('천간 칩은 배율과 관계없이 22 칸이고 한자는 13 굵게입니다', async () => {
    setFontScale(2);
    await show(<StemChip element="fire" hanja="丙" />);
    const { bg, fg } = ohaengColorsOf(lightColors, 'fire');
    expect(flatStyle(byId('stem-chip'))).toMatchObject({
      width: 22,
      height: 22,
      borderRadius: 8,
      backgroundColor: bg,
    });
    expect(flatStyle(screen.getByText('丙', HIDDEN))).toMatchObject({
      color: fg,
      fontSize: 13 * 1.3,
      fontFamily: 'PretendardJP-Bold',
    });
  });

  test('견본은 테두리를 두른 원입니다', async () => {
    await show(<OhaengSwatch element="metal" size={14} />);
    expect(flatStyle(byId('ohaeng-swatch'))).toMatchObject({
      width: 14,
      borderRadius: 7,
      borderColor: lightColors.swatchBorder,
      backgroundColor: lightColors.ohaengMetalSwatch,
    });
  });
});

test('skeleton 자리는 주어진 크기이고 스크린리더에서 빠집니다', async () => {
  await show(<SkeletonBone width={120} height={16} borderRadius={4} />);
  expect(screen.queryByTestId('skeleton-bone')).toBeNull();
  expect(flatStyle(byId('skeleton-bone'))).toMatchObject({ width: 120, height: 16 });
});

test('구분선은 0.5dp이고 카드 안에서 16, 시트 본문에서 0만큼 들입니다', async () => {
  await show(
    <>
      <ListDivider />
      <ListDivider inset={0} />
    </>,
  );
  expect(screen.getAllByTestId('list-divider').map(flatStyle)).toEqual([
    { height: 0.5, marginHorizontal: 16, backgroundColor: lightColors.line },
    { height: 0.5, marginHorizontal: 0, backgroundColor: lightColors.line },
  ]);
});

test('꼬리표와 현재 강조는 정해진 색입니다', async () => {
  await show(
    <HighlightCurrent>
      <StatusTag label="지금" />
      <MeTag label="나" />
    </HighlightCurrent>,
  );
  expect(flatStyle(byId('highlight-current')).backgroundColor).toBe(lightColors.highlightBg);
  expect(flatStyle(byId('status-tag')).backgroundColor).toBe(lightColors.statusBg);
  expect(flatStyle(screen.getByText('나'))).toMatchObject({
    color: lightColors.actionOnPrimary,
    fontSize: 10,
    fontFamily: 'Pretendard-Bold',
  });
});

test('열린 구역 표시: 제목은 한 번만 읽고, 선은 구역 왼쪽 밖 12에 2dp입니다', async () => {
  await show(
    <UnlockMarkRule>
      <UnlockMarkTitle type="labelMd" accessibilityRole="header">
        판정 근거
      </UnlockMarkTitle>
    </UnlockMarkRule>,
  );
  expect(screen.getAllByRole('header', { name: '판정 근거' })).toHaveLength(1);
  expect(flatStyle(byId('unlock-mark-rule'))).toMatchObject({ left: -12, width: 2, top: 0 });
});

describe('LockVeil', () => {
  const textColorOf = (span: Parameters<typeof flatStyle>[0]) =>
    (flatStyle(span) as TextStyle).color;
  const lead = { segments: [{ text: '오늘은 ' }, { text: '용신의', term: 'yongsin' }] };

  test('제목, 앞부분, 상태 낱말을 읽고 자리값은 읽지 않습니다', async () => {
    await show(
      <LockVeil title="판정 근거" lead={lead} lines={lockVeilLines.basis} stateLabel="잠김" />,
    );
    expect(screen.getByLabelText('판정 근거, 오늘은 용신의, 잠김')).toBeOnTheScreen();
    expect(screen.queryByTestId('lock-veil-veil')).toBeNull();

    await screen.unmount();
    await show(<LockVeil spokenTitle="용신" lines={2} stateLabel="잠김" />);
    expect(screen.getByLabelText('용신, 잠김')).toBeOnTheScreen();
  });

  test('두 층은 같은 글과 줄 수이고, 또렷한 층은 앞부분만 흐린 층은 자리값만 보입니다', async () => {
    await show(<LockVeil lead={lead} lines={3} stateLabel="잠김" />);
    const layers = ['clear', 'veil'].map((layer) => byId(`lock-veil-${layer}`));
    const [clear, veil] = layers.map((layer) =>
      layer.children.map((span) => (typeof span === 'string' ? span : textColorOf(span))),
    );

    expect(clear).toEqual([lightColors.textPrimary, INVISIBLE_TEXT]);
    expect(veil).toEqual([INVISIBLE_TEXT, lightColors.textPrimary]);
    expect(layers.map((layer) => Number(layer.props.numberOfLines))).toEqual([3, 3]);
  });

  test('자리값은 언어마다 다르고 D93 금지 글자가 없습니다', async () => {
    const texts = Object.values(lockVeilPlaceholders);
    expect(new Set(texts).size).toBe(3);
    expect(texts.join('')).not.toMatch(/[\u2014\u2013\u00B7]/);

    await show(<LockVeil lines={2} stateLabel="Locked" />, 'en');
    expect(byId('lock-veil-veil')).toHaveTextContent(/^lorem ipsum/);
  });

  test('제목 앞 자물쇠는 옆 글자 단계의 크기이고 글자와 함께 커집니다', async () => {
    setFontScale(1.5);
    await show(<LockVeil title="판정 근거" lines={2} stateLabel="잠김" />);
    const { fontSize } = koType.labelMd;
    expect(flatStyle(byText('판정 근거'))).toMatchObject({ fontSize: fontSize * 1.5 });
    expect(flatStyle(byId('icon-lockSimple-regular')).width).toBe(iconSizeBeside(fontSize) * 1.5);
  });

  test('줄 수는 구역마다 고정입니다', () => {
    expect(lockVeilLines).toEqual({ basis: 3, source: 2, personal: 3, sentenceBlock: 2 });
  });
});
