import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { readContract, readContractBytes } from '../support/contract-files';

import { messagesByLanguage } from '@/core/l10n/messages';
import { primaryButtonHeights } from '@/design/components/action/primary-button';
import { dayVirtueGlyphs } from '@/design/components/sentence/hanja-glyphs';
import { hanjaTagSizes } from '@/design/components/sentence/hanja-tag';
import { sentenceBlockVariants } from '@/design/components/sentence/sentence-block';
import { colorPairSheet } from '@/design/components/today/color-pair-sheet-body';
import { dateHeader } from '@/design/components/today/date-header';
import { dayCharacter } from '@/design/components/today/day-character';
import {
  guideQuestionCard,
  guideQuestionStates,
} from '@/design/components/today/guide-question-card';
import { LUCKY_ROW_INSET, luckyChip } from '@/design/components/today/lucky-card';
import {
  SHARE_IMAGE_PIXEL_RATIO,
  shareImage,
  shareImageVariants,
} from '@/design/components/today/share-image';
import { tagSentenceList } from '@/design/components/today/tag-sentence-list';
import { timeBand, timeBandRings } from '@/design/components/today/time-band';
import { LUCKY_SWATCH_SIZE } from '@/design/elements/ohaeng';
import { OPEN_RING_WIDTH } from '@/design/elements/open-ring';
import { sealSizes } from '@/design/elements/seal';
import { MIN_TARGET } from '@/design/interaction/hit-slop';
import { patterns } from '@/design/interaction/patterns';

interface Component {
  id: string;
  variants: { id: string; parts?: Record<string, unknown>; periods?: unknown }[];
  parts: Record<string, unknown>;
  states: Record<string, Record<string, unknown>>;
  a11y: Record<string, unknown>;
  haptic?: unknown;
}

const { components } = JSON.parse(readContract('docs/identity/design/components/today.json')) as {
  components: Component[];
};

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
function variantOf(id: string, variant: string) {
  const found = specOf(id).variants.find((candidate) => candidate.id === variant);
  if (!found) throw new Error(`${id} ${variant} 변형이 없습니다`);
  return found;
}
const px = (value: number) => ({ value, unit: 'px' });
/** PNG의 폭과 높이는 16바이트부터 4바이트씩입니다. */
const pngSize = (png: Buffer) => ({
  width: png.readUInt32BE(16),
  height: png.readUInt32BE(20),
});
/** 뼈의 크기는 글자로 적혀 있습니다. */
const pxText = (value: number) => `${String(value)}px`;
const spaceToken = (value: number) => `{space.${String(value)}}`;
const percent = (ratio: number) => `${String(ratio * 100)}%`;

describe('date-header', () => {
  const { parts, states } = specOf('date-header');

  test('아래 줄의 순서와 간격, 뼈', () => {
    expect(parts.meta).toMatchObject({
      order: ['lunar', 'iljin', 'virtue'],
      gap: spaceToken(dateHeader.metaGap),
      marginTop: spaceToken(dateHeader.metaMarginTop),
    });
    expect(states.loading?.skeleton).toMatchObject([
      { lines: 1, width: percent(dateHeader.skeletonWidth) },
    ]);
  });

  test('덕일은 오늘에만 있는 작은 길 톤 태그이고, 44까지 눌립니다(V119)', () => {
    expect(parts.virtue).toMatchObject({
      component: 'hanja-tag',
      variant: 'compact',
      tone: 'verdictTone.good',
      slot: 'today.date.virtue',
      keys: { CHEONDEOK: 'todayDateVirtueCheondeok', WOLDEOK: 'todayDateVirtueWoldeok' },
    });
    const { glyph, keys } = parts.virtue as { glyph: string; keys: Record<string, string> };
    expect([...dayVirtueGlyphs.values()]).toEqual([glyph, glyph]);
    for (const messages of Object.values(messagesByLanguage))
      for (const key of Object.values(keys)) expect(messages).toHaveProperty(key);
    expect(variantOf('date-header', 'today').parts).toMatchObject({ virtue: { visible: true } });
    expect(variantOf('date-header', 'day-sheet').parts).toMatchObject({
      virtue: { visible: false },
    });
    expect(hanjaTagSizes.compact.height).toBeLessThan(MIN_TARGET);
  });

  test('그날 시트의 날의 성격 태그 사이(V109)', () => {
    expect(variantOf('date-header', 'day-sheet').parts?.trailing).toMatchObject({
      component: 'hanja-tag',
      variant: 'emphasis',
      gapStart: spaceToken(dateHeader.trailingGap),
    });
  });
});

test('day-character: 배지와 이유, 뼈', () => {
  const { parts, states } = specOf('day-character');
  expect(parts.reason).toMatchObject({ segments: 'sentence-block' });
  expect(states.loading?.skeleton).toMatchObject([
    { bone: 'badge', shape: 'chip', width: pxText(dayCharacter.skeleton.badgeWidth) },
    { bone: 'reason', lines: 1, width: percent(dayCharacter.skeleton.reasonWidth) },
  ]);
});

describe('lucky-card', () => {
  const { parts, states, a11y } = specOf('lucky-card');

  test('칩의 치수와 테두리, 줄의 순서, 뼈', () => {
    expect(parts.chip).toMatchObject({
      bg: '{color.bg.sheet}',
      gap: spaceToken(luckyChip.gap),
      border: { width: px(luckyChip.border) },
    });
    expect(states.open?.parts).toMatchObject({ chip: { border: { width: px(OPEN_RING_WIDTH) } } });
    expect(parts.row).toMatchObject({
      order: ['color', 'direction', 'number', 'time.day', 'time.night'],
    });
    expect(states.loading?.skeleton).toMatchObject([
      {
        shape: 'chip',
        count: luckyChip.skeletonWidths.length,
        widths: luckyChip.skeletonWidths.map(pxText),
        gap: spaceToken(luckyChip.rowGap),
      },
    ]);
    expect(luckyChip.height + LUCKY_ROW_INSET * 2).toBe(a11y.minTarget);
  });

  test('낮과 밤 칩의 아이콘과 때 낱말, 읽는 이름(V115, V116)', () => {
    const [day, night] = variantOf('lucky-card', 'time').periods as Record<string, unknown>[];
    expect(day).toMatchObject({
      id: 'day',
      lead: { icon: 'sun', iconWeight: 'fill', iconColor: '{color.time.day}' },
    });
    expect(day).not.toHaveProperty('word');
    expect(night).toMatchObject({
      id: 'night',
      lead: { icon: 'moon', iconWeight: 'fill', iconColor: '{color.time.night}' },
      word: { type: '{type.label.md}', fg: '{color.text.primary}' },
    });
    expect(a11y.nightLabel).toBe('항목 이름 + 때 낱말 + 값');
  });

  test('색이 둘인 날의 두 칸(V114)', () => {
    expect(variantOf('lucky-card', 'color').parts).toMatchObject({
      lead: { swatch: { size: px(LUCKY_SWATCH_SIZE) } },
      pair: {
        half: {
          paddingX: spaceToken(luckyChip.paddingX),
          gap: spaceToken(luckyChip.gap),
          minTarget: MIN_TARGET,
        },
        divider: {
          color: '{color.line}',
          width: px(luckyChip.pairDivider.width),
          height: px(luckyChip.pairDivider.height),
        },
        basisLabel: false,
      },
    });
  });

  test('두 색 시트(D123)', () => {
    expect(parts.colorPairSheet).toMatchObject({
      intro: {
        slot: 'today.lucky-color.pair.intro',
        type: '{type.caption.lg}',
        fg: '{color.text.secondary}',
        gapBelow: spaceToken(colorPairSheet.introGap),
      },
      section: {
        head: {
          swatch: `ohaeng.swatch ${String(LUCKY_SWATCH_SIZE)}`,
          name: { type: '{type.label.lg}', fg: '{color.text.primary}' },
          gap: spaceToken(colorPairSheet.headGap),
          basisLabel: false,
        },
        body: { segments: 'sentence-block', gapAbove: spaceToken(colorPairSheet.bodyGap) },
        evidenceLink: { component: 'depth-link', variant: 'head-end', subject: '그 색 이름' },
      },
      sections: [
        { bodySlot: 'today.lucky-color.body' },
        { bodySlot: 'today.lucky-color.second.body' },
      ],
      between: {
        divider: 'list.divider',
        insetX: 0,
        gap: spaceToken(colorPairSheet.betweenGap),
      },
    });
  });

  test('24시간 띠(V117, V124, V126)', () => {
    const { head, cell, now, tick } = timeBand;
    const ring = ({ ringWidth, gapWidth }: { ringWidth: number; gapWidth: number }) => ({
      ring: { width: px(ringWidth) },
      gap: { color: '{color.bg.sheet}', width: px(gapWidth) },
    });
    expect(parts.timeBand).toMatchObject({
      heads: {
        height: px(head.height),
        type: '{type.caption.md}',
        fg: '{color.text.secondary}',
        iconGap: spaceToken(head.iconGap),
        gapBelow: spaceToken(head.gapBelow),
      },
      cells: {
        count: cell.count,
        gap: spaceToken(cell.gap),
        height: px(cell.height),
        radius: '{radius.xs}',
        label: { type: '{type.caption.sm}' },
        day: { bg: '{color.ohaeng.earth.bg}', fg: '{color.ohaeng.earth.fg}' },
        night: { bg: '{color.ohaeng.water.bg}', fg: '{color.ohaeng.water.fg}' },
        pick: {
          placement: 'inside',
          opened: {
            ...ring(timeBandRings.opened),
            labelWeight: Number(timeBandRings.opened.labelWeight),
          },
          other: { ...ring(timeBandRings.other), labelWeight: 'inherit' },
        },
      },
      now: {
        line: {
          color: '{color.text.primary}',
          width: px(now.lineWidth),
          overhang: px(now.overhang),
        },
        tag: {
          bg: '{color.inverse.bg}',
          fg: '{color.inverse.fg}',
          type: '{type.caption.sm}',
          radius: '{radius.full}',
          paddingX: spaceToken(now.tagPaddingX),
        },
      },
      ticks: {
        type: '{type.caption.sm}',
        fg: '{color.text.secondary}',
        fontFeatures: ['tnum'],
        align: ['start', 'center', 'end'],
        dayWordGap: spaceToken(tick.dayWordGap),
        gapAbove: spaceToken(tick.gapAbove),
        overlap: {
          minGap: spaceToken(tick.minGap),
          placeOrder: ['띠 시작', '띠 끝', '낮과 밤 경계'],
          lineGap: spaceToken(tick.rowGap),
        },
      },
      a11y: { textScaleMax: timeBand.textScaleMax },
    });
  });
});

test('tag-sentence-list: 줄과 구분선, 일기 링크', () => {
  expect(specOf('tag-sentence-list').parts).toMatchObject({
    head: { marginBottom: spaceToken(tagSentenceList.headGap) },
    row: {
      paddingTop: spaceToken(tagSentenceList.rowPadding),
      paddingBottom: spaceToken(tagSentenceList.rowPadding),
      label: { width: px(tagSentenceList.labelWidth) },
      sentence: { marginStart: spaceToken(tagSentenceList.labelGap) },
    },
    divider: { element: 'list.divider', insetX: 0 },
    diaryLink: {
      marginTop: spaceToken(tagSentenceList.diaryLink.marginTop),
      chevron: { gap: spaceToken(tagSentenceList.diaryLink.caretGap) },
      label: { type: '{type.label.lg}', fg: '{color.action.primary}' },
      minTarget: MIN_TARGET,
    },
  });
});

test('guide-question-card: 상태, 다 채운 날, 뼈', () => {
  const { states, haptic } = specOf('guide-question-card');
  expect(Object.keys(states).sort()).toEqual(['loading', ...guideQuestionStates].sort());
  expect(states.full).toMatchObject({
    labelKey: 'todayGuideCtaFull',
    parts: {
      action: { variant: 'quiet', state: 'disabled' },
      seal: { size: px(sealSizes.card), layer: 'behind-action-label' },
    },
  });
  expect(haptic).toEqual([]);
  expect(states.loading?.skeleton).toMatchObject([
    { bone: 'container', shape: 'card' },
    { bone: 'header', width: percent(guideQuestionCard.eyebrowSkeletonWidth) },
    { bone: 'question', lines: sentenceBlockVariants.card.skeletonLines },
    { bone: 'action', shape: 'button', height: pxText(primaryButtonHeights.regular) },
  ]);
});

describe('share-image', () => {
  const { parts, states, a11y } = specOf('share-image');

  test('비율마다의 크기와 내용', () => {
    const variants = Object.entries(shareImageVariants);
    expect(specOf('share-image').variants.map(({ id }) => id)).toEqual(variants.map(([id]) => id));
    const linesOf = { story: 'all', feed: 2, square: 'first-sentence' };
    for (const [id, { height, chips, hasReason }] of variants)
      expect(variantOf('share-image', id).parts).toMatchObject({
        canvas: {
          width: px(shareImage.width * SHARE_IMAGE_PIXEL_RATIO),
          height: px(height * SHARE_IMAGE_PIXEL_RATIO),
        },
        reason: { visible: hasReason },
        sentence: { lines: linesOf[id as keyof typeof linesOf] },
        chips: { count: chips },
      });
    expect(shareImageVariants.feed.sentenceLines).toBe(linesOf.feed);
  });

  test('라이트 고정, 비율이 바뀔 때의 패턴, 미리보기, 읽는 이름', () => {
    expect(parts.canvas).toEqual({ bg: '{gradient.today}', theme: 'light-fixed' });
    expect(states.ratioChanged).toEqual({ pattern: patterns.appearSeep.id });
    expect(parts.preview).toEqual({ shadow: '{shadow.raised}', radius: '{radius.md}' });
    expect(a11y).toEqual({
      role: 'image',
      label: messagesByLanguage.ko.shareImageSemantics,
      altText: '문장 전체',
    });
  });

  test('로고는 design 원본(V99)을 내보내는 크기로 줄인 판입니다', () => {
    const { asset } = parts.logo as { asset: string };
    const original = readContractBytes(`docs/identity/design/${asset}`);
    // 다르면 원본이 바뀐 것입니다. assets/brand/README.md의 명령으로 다시 만들고 이 값을 고칩니다.
    expect(createHash('sha256').update(original).digest('hex')).toBe(
      'c84a366da16e298881e10bd05b507612629d6d7942f0ed74a1d6b7eea6aa6c29',
    );

    const { width, height } = shareImage.logo;
    const reduced = readFileSync(`${__dirname}/../../assets/brand/myungli/lockup.png`);
    const ratioOf = (png: Buffer) => pngSize(png).width / pngSize(png).height;
    expect(width / height).toBeCloseTo(ratioOf(original));
    expect(pngSize(reduced).height).toBe(height * SHARE_IMAGE_PIXEL_RATIO);
    expect(ratioOf(reduced)).toBeCloseTo(ratioOf(original), 1);
  });
});
