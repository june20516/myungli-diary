import { readContract } from '../support/contract-files';

import { dateBlock } from '@/design/components/diary/date-block';
import { diaryBody } from '@/design/components/diary/diary-editor';
import { diaryEntry } from '@/design/components/diary/diary-entries';
import { diaryPaper } from '@/design/components/diary/diary-paper';
import { diaryQuestion } from '@/design/components/diary/diary-question';
import { diaryRow } from '@/design/components/diary/diary-row';
import { dayKindBars, diarySummary } from '@/design/components/diary/diary-summary';
import { draftIndicator } from '@/design/components/diary/draft-indicator';
import { scrollHint } from '@/design/components/frame/scroll-hint';
import { dayKindGlyphs } from '@/design/components/sentence/hanja-glyphs';
import { sentenceBlockVariants } from '@/design/components/sentence/sentence-block';
import { sealSizes } from '@/design/elements/seal';
import { MIN_TARGET } from '@/design/interaction/hit-slop';
import { iconSizes, lightColors, space } from '@/design/tokens/gen/tokens';

type Parts = Record<string, Record<string, unknown>>;
interface Component {
  id: string;
  variants?: { id: string; parts: Parts }[];
  parts: Parts;
  states: Record<string, { threshold?: number; skeleton?: Record<string, unknown>[] }>;
  a11y: Record<string, unknown>;
}

function specOf(file: 'diary' | 'frame', id: string): Component {
  const { components } = JSON.parse(
    readContract(`docs/identity/design/components/${file}.json`),
  ) as { components: Component[] };
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const variantOf = ({ variants }: Component, id: string): Parts =>
  variants?.find((variant) => variant.id === id)?.parts ?? {};
const bonesOf = ({ states }: Component): Parts =>
  Object.fromEntries(
    (states.loading?.skeleton ?? []).map((bone) => [String(bone.bone), bone] as const),
  );
const px = (value: number) => ({ value, unit: 'px' });

/** `{space.12}`처럼 적은 간격 토큰의 값. */
const spaceOf = (token: unknown) =>
  space[String(token).replace(/^\{space\.(\d+)\}$/, 's$1') as keyof typeof space];

/** `{color.timeline.entry}`처럼 적은 색 토큰의 이름. */
const colorName = (token: unknown) =>
  String(token)
    .slice('{color.'.length, -1)
    .replace(/[.-](\w)/g, (_, letter: string) => letter.toUpperCase());

describe('diary-row', () => {
  const spec = specOf('diary', 'diary-row');
  const { parts } = spec;

  test('변형과 상태', () => {
    expect(spec.variants?.map(({ id }) => id)).toEqual(['day', 'entries']);
    expect(Object.keys(spec.states)).toEqual(['pressed', 'loading']);
  });

  test('날짜 열', () => {
    expect(parts.dateColumn?.width).toEqual(px(diaryRow.dateColumn.width));
    expect(parts.number).toMatchObject({
      fontSize: px(diaryRow.number.size),
      fontWeight: Number(diaryRow.number.weight),
      fontFeatures: ['tnum'],
    });
    expect(parts.seal).toMatchObject({ variant: 'soft', size: px(sealSizes.row) });
    expect(spaceOf(parts.weekday?.marginTop)).toBe(diaryRow.weekdayGap);
  });

  test('한 편 카드와 묶음 카드의 간격', () => {
    expect(spaceOf(parts.preview?.marginTop)).toBe(diaryRow.single.dayKindGap);
    expect(spaceOf(parts.tag?.marginTop)).toBe(diaryRow.single.tagsGap);
    const group = variantOf(spec, 'day').group as Record<string, unknown> & Parts;
    expect(group.order).toEqual(['dayKind', 'entries', 'tag']);
    expect(group.pressable).toBe(false);
    expect(group.preview?.visible).toBe(false);
    expect(spaceOf(group.entriesMarginTop)).toBe(diaryRow.group.dayKindGap);
    expect(spaceOf(group.dayKind?.marginBottom)).toBe(diaryRow.group.dayKindGap);
    expect(spaceOf(group.tag?.marginTop)).toBe(diaryRow.group.tagsGap);
  });

  test('태그 줄: 모두 한 줄에 두고 흐림만', () => {
    expect(parts.tag).toMatchObject({
      count: 'all',
      order: '대표 태그 순위',
      whenMissing: 'hide',
      row: {
        lines: 1,
        wrap: false,
        hint: {
          component: 'scroll-hint',
          parts: { arrows: { visible: false } },
          fadeTo: '{color.bg.sheet}',
        },
      },
      hiddenIn: ['tag-diary'],
    });
    expect(spaceOf(parts.tag?.gap)).toBe(diaryRow.tagGap);
  });

  test('일기 한 편의 줄', () => {
    const entry = parts.entry as Record<string, unknown> & Parts;
    expect(entry.time).toMatchObject({
      source: 'createdAt',
      type: '{type.caption.md}',
      format: 'HH:mm',
      wrap: false,
    });
    expect(entry.preview).toMatchObject({
      maxLines: diaryEntry.previewMaxLines,
      baseline: 'time',
      emptyKeepsLineHeight: true,
    });
    expect(spaceOf(entry.preview?.marginStart)).toBe(diaryEntry.timeGap);
    expect(entry.chevron).toMatchObject({ icon: 'caret-right', weight: 'light' });
    expect(entry.chevron?.size).toBe(`{size.icon.${String(iconSizes.s16)}}`);
    expect(spaceOf(entry.chevron?.marginStart)).toBe(diaryEntry.chevronGap);
    expect(spaceOf(entry.paddingY)).toBe(diaryEntry.paddingY);
    expect(entry.minHeight).toEqual(px(diaryEntry.minHeight));
    expect(entry.divider).toMatchObject({
      style: 'dashed',
      width: px(diaryEntry.divider.width),
      dashLength: px(diaryEntry.divider.dashLength),
      dashGap: px(diaryEntry.divider.dashGap),
      color: '{color.timeline.entry}',
      between: 'entries-only',
      span: 'row',
      inMinHeight: true,
    });
  });

  test('오늘 화면의 바탕', () => {
    const { container, head } = variantOf(spec, 'entries');
    const { today, 'day-sheet': daySheet } = container?.byScreen as Parts;
    expect(today).toMatchObject({ bg: '{color.bg.sheet}', radius: '{radius.lg}' });
    expect(spaceOf(today?.paddingX)).toBe(diaryEntry.card.paddingX);
    expect(spaceOf(today?.paddingY)).toBe(diaryEntry.card.paddingY);
    expect(spaceOf(today?.marginTop)).toBe(diaryEntry.card.marginTop);
    expect(daySheet).toBe('none');
    expect(head?.visible).toBe(false);
  });

  test('불러오는 중 뼈', () => {
    const { dayKind, tag, preview, entry } = bonesOf(spec);
    expect(dayKind?.width).toBe(`${String(diaryRow.skeleton.dayKindWidth)}px`);
    expect(tag?.width).toBe(`${String(diaryRow.skeleton.tagWidth)}px`);
    expect(preview?.lines).toBe(sentenceBlockVariants.preview.skeletonLines);
    expect(entry?.rows).toBe(diaryEntry.skeleton.rows);
  });
});

test('scroll-hint: 흐림 폭과 화살표', () => {
  const { parts } = specOf('frame', 'scroll-hint');
  expect(parts.fade).toMatchObject({ width: px(scrollHint.fadeWidth), to: '{color.bg.sheet}' });
  expect(parts.arrows).toMatchObject({
    minTarget: MIN_TARGET,
    hiddenWhenNoMore: true,
    start: { icon: 'caret-double-left', weight: 'light' },
    end: { icon: 'caret-double-right', weight: 'light' },
  });
  expect(spaceOf(parts.arrows?.marginTop)).toBe(scrollHint.arrowsGap);
});

test('date-block: 숫자, 간격, 일진 뼈', () => {
  const spec = specOf('diary', 'date-block');
  const { container, day, iljin } = spec.parts;
  expect(spaceOf(container?.gap)).toBe(dateBlock.gap);
  expect(day).toMatchObject({
    fontSize: px(dateBlock.day.size),
    fontWeight: Number(dateBlock.day.weight),
    lineHeight: dateBlock.day.lineRatio,
  });
  expect(iljin).toMatchObject({ fontFallback: '{font.family.hanja}', whenMissing: 'hide' });
  expect(spaceOf(iljin?.marginTop)).toBe(dateBlock.iljinGap);
  expect(bonesOf(spec).iljin?.width).toBe(`${String(dateBlock.iljinSkeletonWidth)}px`);
  expect(spec.a11y).toMatchObject({ role: 'header', readsHanja: false });
});

test('draft-indicator: 간격과 상태', () => {
  const { parts, states, a11y } = specOf('diary', 'draft-indicator');
  expect(spaceOf(parts.container?.gap)).toBe(draftIndicator.gap);
  expect(spaceOf(parts.count?.marginStart)).toBe(draftIndicator.countGap);
  expect(Object.keys(states)).toEqual(['local', 'saving', 'saved']);
  expect(a11y).toMatchObject({ role: 'status', liveRegion: 'polite', countAnnounced: false });
});

test('diary-summary: 치수, 막대 순서와 색, 상한', () => {
  const spec = specOf('diary', 'diary-summary');
  const { count, countUnit, dayKinds, tags } = spec.parts as Record<string, Parts>;
  expect(count).toMatchObject({
    fontSize: px(diarySummary.count.size),
    fontWeight: Number(diarySummary.count.weight),
  });
  expect(spaceOf(countUnit?.marginStart)).toBe(diarySummary.count.unitGap);
  expect(dayKinds?.order).toEqual(dayKindBars.map(({ kind }) => kind.toUpperCase()));
  for (const { kind, fill } of dayKindBars) {
    expect(colorName(dayKinds?.fill?.[kind.toUpperCase()])).toBe(fill);
    expect(lightColors[fill]).toBeDefined();
    expect(dayKindGlyphs[kind]).toBeDefined();
  }
  expect(dayKinds?.name?.width).toEqual(px(diarySummary.nameWidth));
  expect(dayKinds?.bar?.height).toEqual(px(diarySummary.barHeight));
  expect(dayKinds?.count?.width).toEqual(px(diarySummary.daysWidth));
  expect(dayKinds?.row?.minHeight).toEqual(px(diarySummary.rowMinHeight));
  expect(tags?.tag?.max).toBe(diarySummary.maxTags);
  expect(spec.states.few?.threshold).toBe(diarySummary.fewThreshold);
  expect(spec.a11y.textScaleMax).toBe(diarySummary.textScaleMax);
  const bones = bonesOf(spec);
  expect(bones.count?.width).toBe(`${String(diarySummary.skeleton.countWidth)}px`);
  expect(bones.dayKinds?.rows).toBe(diarySummary.skeleton.rows);
  expect(bones.tags?.count).toBe(diarySummary.skeleton.tags);
});

describe('diary-editor', () => {
  const spec = specOf('diary', 'diary-editor');
  const { question, tags } = spec.parts;
  const edit = variantOf(spec, 'edit').question as Parts;

  test('인용한 질문과 대표 태그의 치수', () => {
    expect(question?.fontSize).toEqual(px(diaryPaper.question.size));
    expect(spaceOf(question?.marginBottom)).toBe(diaryPaper.question.marginBottom);
    expect(spaceOf(question?.paddingStart)).toBe(diaryPaper.question.paddingStart);
    expect(question?.quoteLine).toMatchObject({
      color: '{color.action.primary}',
      width: px(diaryPaper.quoteLine.width),
    });
    expect(tags).toMatchObject({ component: 'hanja-tag', variant: 'default' });
    expect(tags?.opens).toMatchObject({ diaryLink: true });
    expect(spaceOf(tags?.gap)).toBe(diaryPaper.tags.gap);
    expect(spaceOf(tags?.marginTop)).toBe(diaryPaper.tags.marginTop);
  });

  test('바꾸기와 떼기', () => {
    const { swap, remove } = edit;
    expect(spaceOf(swap?.marginStart)).toBe(diaryQuestion.actionsGap);
    for (const [action, icon] of [
      [swap, 'arrows-clockwise'],
      [remove, 'x'],
    ] as const) {
      expect(action).toMatchObject({
        icon,
        weight: 'light',
        size: `{size.icon.${String(diaryQuestion.action.iconSize)}}`,
        color: '{color.text.secondary}',
        minTarget: diaryQuestion.action.target,
        align: 'first-line',
        keepsBody: true,
      });
    }
    expect(remove?.slot).toBe('diary-edit.guide.remove');
    expect(remove?.visibleWhen).toContain('고치기(?id=)에는 떼기와 권유 글자(다시 붙이기)가 없음');
  });

  test('질문을 뗀 자리의 권유 줄', () => {
    const { detached, guideStates } = edit;
    expect(detached).toMatchObject({
      slot: 'diary-edit.guide.attach',
      type: '{type.sentence.body}',
      fontSize: px(diaryPaper.question.size),
      fg: '{color.invite.fg}',
      quoteLine: { visible: false },
      paddingStart: 0,
      minTarget: diaryQuestion.detached.minHeight,
      trailingIcon: {
        icon: 'chat-teardrop-dots',
        weight: 'light',
        size: 'adjacent-text',
        color: '{color.invite.fg}',
        gap: `{space.${String(diaryQuestion.detached.iconGap)}}`,
        decorative: true,
      },
    });
    expect(guideStates?.detached).toEqual({ shows: ['detached'] });
    expect(guideStates?.transitions).toMatchObject([
      { from: 'attached', to: 'detached' },
      { from: 'detached', to: 'attached' },
    ]);
  });

  test('본문 줄 수와 뼈', () => {
    const { body, question: questionBone } = bonesOf(spec);
    expect(spec.parts.body?.minLines).toBe(diaryBody.minLines);
    expect(body?.lines).toBe(diaryPaper.skeleton.bodyLines);
    expect(questionBone?.lines).toBe(diaryPaper.skeleton.questionLines);
  });
});
