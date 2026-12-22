import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { readContract } from '../support/contract-files';
import { DesignHarness, flatStyle, setFontScale } from '../support/design-harness';

import { iconSizeBeside, iconWeightBeside } from '@/design/elements/app-icon';
import { keyboardDismiss } from '@/design/elements/keyboard-dismiss';
import { lockVeilBlur, lockVeilLines } from '@/design/elements/lock-veil';
import {
  OHAENG_TEXT_SCALE_MAX,
  OhaengCell,
  ohaengCellSizes,
  OhaengSwatch,
  stemChipSize,
} from '@/design/elements/ohaeng';
import { OPEN_RING_WIDTH } from '@/design/elements/open-ring';
import { sealShape, sealSizes } from '@/design/elements/seal';
import { MeTag, StatusTag } from '@/design/elements/tags';
import { unlockRule } from '@/design/elements/unlock-mark';
import { iconSizes, space } from '@/design/tokens/gen/tokens';

interface Px {
  value: number;
}

/** 숫자를 대조하는 요소의 모양. */
interface Elements {
  seal: {
    sizes: { size: Px }[];
    path: string;
    rotate: number;
    variants: { outline: { width: Px } };
  };
  icon: { adjacentText: { maxFontSize: number | null; size: string }[] };
  'ohaeng.cell': {
    border: { byElement: Record<string, string>; width: Px };
    sizes: { pillar: { height: Px }; small: { width: Px; height: Px; hanjaSize: Px } };
    textScaleMax: number;
  };
  'ohaeng.swatch': { border: { width: Px } };
  'stem.chip': { size: Px; hanja: { fontSize: Px }; textScaleMax: number };
  'lock.veil': { lines: Record<string, number>; body: { blur: Px; opacity: number } };
  'open.ring': { border: { width: Px } };
  'unlock.mark': { rule: { angle: number; width: Px; offsetStart: Px } };
  'tag.me': { fontSize: Px };
  'tag.status': { padding: { x: Px; y: Px } };
  'keyboard.dismiss': { inset: string; size: Px; icon: Record<string, string> };
}

const { elements } = JSON.parse(readContract('docs/identity/design/components/elements.json')) as {
  elements: Elements;
};

const show = (element: ReactElement) => render(<DesignHarness>{element}</DesignHarness>);
const styleOf = (testID: string) =>
  flatStyle(screen.getByTestId(testID, { includeHiddenElements: true }));

beforeEach(() => {
  setFontScale(1);
});

test('seal: 크기, 경로, 기울기, 테두리 굵기', () => {
  const { sizes, path, rotate, variants } = elements.seal;
  expect(Object.values(sealSizes)).toEqual(sizes.map(({ size }) => size.value));
  expect(sealShape).toMatchObject({
    path,
    tilt: rotate,
    outlineWidth: variants.outline.width.value,
  });
});

test('icon: 옆 글자 크기 구간마다의 크기와 굵기 짝', () => {
  const LARGEST_TEXT = 100;
  for (const { maxFontSize, size } of elements.icon.adjacentText) {
    const expected = Number(/\d+/.exec(size)?.[0]);
    expect(Object.values(iconSizes)).toContain(expected);
    expect(iconSizeBeside(maxFontSize ?? LARGEST_TEXT)).toBe(expected);
  }
  expect([iconWeightBeside('500'), iconWeightBeside('600')]).toEqual(['light', 'regular']);
});

test('ohaeng.cell, stem.chip: 크기, 한자 크기, 배율 상한', () => {
  const { sizes, textScaleMax } = elements['ohaeng.cell'];
  const chip = elements['stem.chip'];
  expect(ohaengCellSizes).toEqual({
    pillar: { width: undefined, height: sizes.pillar.height.value },
    small: {
      width: sizes.small.width.value,
      height: sizes.small.height.value,
      hanja: sizes.small.hanjaSize.value,
    },
  });
  expect(stemChipSize).toEqual({ side: chip.size.value, hanja: chip.hanja.fontSize.value });
  expect([textScaleMax, chip.textScaleMax]).toEqual([OHAENG_TEXT_SCALE_MAX, OHAENG_TEXT_SCALE_MAX]);
});

test.each(['wood', 'fire', 'earth', 'metal', 'water'] as const)(
  'ohaeng.cell: %s 테두리는 명세에 있을 때만 그립니다',
  async (element) => {
    const { byElement, width } = elements['ohaeng.cell'].border;
    await show(<OhaengCell element={element} hanja="甲" />);
    expect(styleOf('ohaeng-cell').borderWidth).toBe(element in byElement ? width.value : undefined);
  },
);

test('ohaeng.swatch, open.ring, unlock.mark: 선 굵기와 자리', async () => {
  await show(<OhaengSwatch element="wood" size={14} />);
  expect(styleOf('ohaeng-swatch').borderWidth).toBe(elements['ohaeng.swatch'].border.width.value);
  expect(OPEN_RING_WIDTH).toBe(elements['open.ring'].border.width.value);

  const { angle, width, offsetStart } = elements['unlock.mark'].rule;
  expect(unlockRule).toEqual({ angle, width: width.value, offsetStart: offsetStart.value });
});

test('lock.veil: 구역마다의 줄 수, 흐림, 투명도', () => {
  const { lines, body } = elements['lock.veil'];
  const { sentenceBlock, ...sections } = lockVeilLines;
  expect({ ...sections, 'sentence-block locked': sentenceBlock }).toEqual(lines);
  expect(lockVeilBlur).toEqual({ sigma: body.blur.value, opacity: body.opacity });
});

test('tag.status, tag.me: 여백과 글자 크기', async () => {
  await show(
    <>
      <StatusTag label="지금" />
      <MeTag label="나" />
    </>,
  );
  const { padding } = elements['tag.status'];
  expect(styleOf('status-tag')).toMatchObject({
    paddingHorizontal: padding.x.value,
    paddingVertical: padding.y.value,
  });
  expect(flatStyle(screen.getByText('나'))).toMatchObject({
    fontSize: elements['tag.me'].fontSize.value,
  });
});

test('keyboard.dismiss: 지름, 키보드와의 거리, 아이콘', () => {
  const { size, inset, icon } = elements['keyboard.dismiss'];
  expect(size.value).toBe(keyboardDismiss.diameter);
  expect(inset).toBe('{space.12}');
  expect(keyboardDismiss.aboveKeyboard).toBe(space.s12);
  expect(icon).toMatchObject({
    icon: 'caret-down',
    weight: 'regular',
    size: '{size.icon.20}',
    color: '{color.text.primary}',
  });
});
