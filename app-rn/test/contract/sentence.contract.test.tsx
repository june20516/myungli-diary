import { render, screen } from '@testing-library/react-native';

import { readContract } from '../support/contract-files';
import { DesignHarness, flatStyle } from '../support/design-harness';

import { messagesByLanguage } from '@/core/l10n/messages';
import { evidenceHitSlop, evidenceIcon } from '@/design/components/sentence/depth-link';
import {
  dayKindGlyphs,
  dayVirtueGlyphs,
  scoreItemGlyphs,
  tagGlyphs,
  tenGodGroupGlyphs,
} from '@/design/components/sentence/hanja-glyphs';
import {
  ganjiElements,
  HANJA_TAG_SKELETON_WIDTH,
  HanjaTag,
  type HanjaTagProps,
  hanjaTagSizes,
} from '@/design/components/sentence/hanja-tag';
import { LINK_CARET_GAP } from '@/design/components/sentence/link-label';
import {
  lockedSentenceLabels,
  sentenceBlockVariants,
} from '@/design/components/sentence/sentence-block';
import { lockVeilLines } from '@/design/elements/lock-veil';
import { OPEN_RING_WIDTH } from '@/design/elements/open-ring';
import { sealSizes } from '@/design/elements/seal';
import { MIN_TARGET } from '@/design/interaction/hit-slop';
import { lightColors } from '@/design/tokens/gen/tokens';

interface Tone {
  bg: string;
  fg: string;
  border?: { color: string };
}
type Parts = Record<string, Record<string, unknown>>;
interface Component {
  id: string;
  variants?: { id: string; parts?: Parts }[];
  parts: Parts;
  states: Record<string, { parts?: Parts; skeleton?: { width?: string; lines?: string }[] }>;
  a11y: Record<string, unknown>;
}

const { components } = JSON.parse(
  readContract('docs/identity/design/components/sentence.json'),
) as { components: Component[] };

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const variantOf = (id: string, variant: string): Parts =>
  specOf(id).variants?.find((candidate) => candidate.id === variant)?.parts ?? {};
const px = (value: number) => ({ value, unit: 'px' });
const camelCase = (path: string) =>
  path.replace(/[.-](\w)/g, (_, letter: string) => letter.toUpperCase());

/** `{color.tag.good.bg}` 같은 참조의 라이트 값. */
function colorOf(reference: string | undefined): string | undefined {
  if (reference === undefined || reference === 'transparent') return undefined;
  const name = camelCase(reference.replace(/^\{color\.|\}$/g, ''));
  const color = lightColors[name as keyof typeof lightColors];

  if (!color) throw new Error(`모르는 색입니다: ${reference}`);
  return color;
}

describe('sentence-block', () => {
  test('변형과 미리보기 글자', () => {
    expect(specOf('sentence-block').variants?.map(({ id }) => id)).toEqual(
      Object.keys(sentenceBlockVariants),
    );
    const { text } = variantOf('sentence-block', 'preview');
    expect(text?.fontSize).toEqual(px(sentenceBlockVariants.preview.line.size));
    expect(text?.maxLines).toBe(sentenceBlockVariants.preview.maxLines);
  });

  test('뼈와 잠긴 문장의 줄 수', () => {
    const { states } = specOf('sentence-block');
    const lines = Object.entries(sentenceBlockVariants)
      .map(([id, { skeletonLines }]) => `${id} ${String(skeletonLines)}`)
      .join(', ');
    expect(states.loading?.skeleton?.[0]?.lines).toContain(lines);
    expect(states.locked?.parts?.text?.lines).toBe(lockVeilLines.sentenceBlock);
  });

  test('잠긴 문장을 읽는 두 슬롯과 문구', () => {
    const { name, state } = lockedSentenceLabels;
    const { a11y } = specOf('sentence-block');
    expect([a11y.lockedNameSlot, a11y.lockedLabelSlot]).toEqual([name.slot, state.slot]);
    for (const { slot, message } of [name, state]) {
      expect(message).toBe(camelCase(slot));
      expect(Object.keys(messagesByLanguage.ko)).toContain(message);
    }
  });
});

test('depth-link: 근거 아이콘과 터치, 열린 날의 각도, 화살표 사이', () => {
  const { icon } = specOf('depth-link').parts;
  expect(icon).toMatchObject({
    icon: 'book-open-text',
    size: `{size.icon.${String(evidenceIcon.size)}}`,
    minTarget: evidenceIcon.minTarget,
    unlocked: { fill: '{gradient.unlocked}', angle: evidenceIcon.unlockedAngle },
  });
  const { top, bottom, left } = evidenceHitSlop;
  expect(evidenceIcon.size + top + bottom).toBe(evidenceIcon.minTarget);
  expect(evidenceIcon.size + left).toBe(evidenceIcon.minTarget);
  expect(variantOf('depth-link', 'navigate').chevron).toMatchObject({
    icon: 'caret-right',
    gap: `{space.${String(LINK_CARET_GAP)}}`,
  });
});

test('reaction-button: 터치와 도장 크기', () => {
  const { target, seal } = specOf('reaction-button').parts;
  expect(target?.size).toEqual(px(MIN_TARGET));
  expect(seal?.size).toEqual(px(sealSizes.row));
});

test.each(['term-token', 'hanja-tag', 'reaction-button'])('%s: 최소 터치', (id) => {
  expect(specOf(id).a11y.minTarget).toBe(MIN_TARGET);
});

describe('hanja-tag', () => {
  const { parts } = specOf('hanja-tag');

  test('글자표는 명세의 21자입니다(V70)', () => {
    const contract = Object.values(parts.glyphs as Parts).flatMap((group) => Object.keys(group));
    const drawn = [
      ...Object.values(dayKindGlyphs),
      ...Object.values(tenGodGroupGlyphs),
      ...dayVirtueGlyphs.values(),
      ...tagGlyphs.values(),
      ...scoreItemGlyphs.values(),
    ];
    expect(contract).toHaveLength(21);
    expect(new Set(drawn)).toEqual(new Set(contract));
    expect(new Set(dayVirtueGlyphs.values())).toEqual(
      new Set(Object.keys((parts.glyphs as Parts).virtueDay ?? {})),
    );
  });

  test.each([
    ['regular', parts],
    ['compact', variantOf('hanja-tag', 'compact')],
  ] as const)('%s의 치수', (size, { pill, glyph }) => {
    const drawn = hanjaTagSizes[size];
    expect(pill).toMatchObject({
      height: px(drawn.height),
      paddingStart: '{space.4}',
      paddingEnd: `{space.${String(drawn.paddingEnd)}}`,
      gap: `{space.${String(drawn.gap)}}`,
    });
    expect(glyph).toMatchObject({ size: px(drawn.glyph), fontSize: px(drawn.glyphFont) });
  });

  test('고른 테두리와 뼈의 폭', () => {
    const { border } = variantOf('hanja-tag', 'selected').pill ?? {};
    expect(border).toMatchObject({
      color: '{color.action.primary}',
      width: px(OPEN_RING_WIDTH),
    });
    expect(specOf('hanja-tag').states.loading?.skeleton?.[0]?.width).toBe(
      `${String(HANJA_TAG_SKELETON_WIDTH)}px`,
    );
  });

  test('간지의 오행', () => {
    const { stems, branches } = variantOf('hanja-tag', 'ganji').ganjiGlyphs as Parts;
    expect(Object.fromEntries(ganjiElements)).toEqual({ ...stems, ...branches });
  });

  async function expectColors(props: Partial<HanjaTagProps>, { bg, fg, border }: Tone) {
    await render(
      <DesignHarness>
        <HanjaTag {...{ glyph: '用', label: '이름', ...props }} />
      </DesignHarness>,
    );
    expect(flatStyle(screen.getByTestId('hanja-tag-pill')).backgroundColor).toBe(colorOf(bg));
    expect(flatStyle(screen.getByText('이름'))).toMatchObject({ color: colorOf(fg) });
    const ring = screen.queryByTestId('hanja-tag-ring');
    expect(ring && flatStyle(ring).borderColor).toBe(border ? colorOf(border.color) : null);
  }

  const tone = parts.tone as {
    dayKind: Record<string, Tone>;
    otherTerms: Tone;
    verdictTone: Record<string, Tone>;
  };
  const emphasis = variantOf('hanja-tag', 'emphasis').tone as { dayKind: Record<string, Tone> };
  const toneNamed = (name: string) => name.toLowerCase() as HanjaTagProps['tone'];

  test.each(Object.entries({ ...tone.dayKind, ...tone.verdictTone, TERM: tone.otherTerms }))(
    '%s의 색',
    async (name, spec) => {
      await expectColors({ tone: toneNamed(name) } as Partial<HanjaTagProps>, spec);
    },
  );

  test.each(Object.entries(emphasis.dayKind))('강조한 %s의 색', async (name, spec) => {
    await expectColors(
      { variant: 'emphasis', tone: toneNamed(name) } as Partial<HanjaTagProps>,
      spec,
    );
  });

  test.each([
    ['甲', 'wood'],
    ['丙', 'fire'],
    ['戊', 'earth'],
    ['庚', 'metal'],
    ['壬', 'water'],
  ])('간지 %s의 색', async (glyph, element) => {
    const ganji = variantOf('hanja-tag', 'ganji');
    const color = (ganji.tone?.byElement as Record<string, Tone>)[element];
    const border = (ganji.pill?.border as { byElement: Record<string, string> }).byElement[element];
    if (!color) throw new Error(`${element} 색이 없습니다`);
    await expectColors(
      { variant: 'ganji', glyph },
      { ...color, ...(border !== undefined && { border: { color: border } }) },
    );
    const glyphColor = (ganji.glyph?.fg as { byElement: Record<string, string> }).byElement[
      element
    ];
    expect(flatStyle(screen.getByText(glyph))).toMatchObject({ color: colorOf(glyphColor) });
  });
});
