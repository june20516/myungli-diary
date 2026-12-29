import { readContract } from '../support/contract-files';

import { messagesByLanguage } from '@/core/l10n/messages';
import { LEGEND_SWATCH_SIZE, legendLevels } from '@/design/components/calendar/calendar-legend';
import { calendarMonth } from '@/design/components/calendar/calendar-month';
import { dayCell, dayLuckColors } from '@/design/components/calendar/day-cell';
import { eventRow } from '@/design/components/calendar/event-row';
import { fortuneVerdict } from '@/design/components/calendar/fortune-verdict';
import { scoreRow, scoreSigns } from '@/design/components/calendar/score-row';
import { sealSizes } from '@/design/elements/seal';
import { MIN_TARGET } from '@/design/interaction/hit-slop';
import { lightColors, space } from '@/design/tokens/gen/tokens';

type Parts = Record<string, Record<string, unknown>>;
interface Component {
  id: string;
  variants?: { id: string; parts: Parts }[];
  parts: Parts;
  states: Record<
    string,
    {
      parts?: Parts;
      steps?: string[];
      a11y?: string;
      initial?: boolean;
      pressable?: boolean;
      skeleton?: Record<string, unknown>[];
    }
  >;
  a11y: Record<string, unknown>;
}

const { components } = JSON.parse(
  readContract('docs/identity/design/components/calendar.json'),
) as { components: Component[] };

function specOf(id: string): Component {
  const spec = components.find((component) => component.id === id);
  if (!spec) throw new Error(`${id} 명세가 없습니다`);
  return spec;
}
const variantOf = (id: string, variant: string): Parts =>
  specOf(id).variants?.find((candidate) => candidate.id === variant)?.parts ?? {};
const px = (value: number) => ({ value, unit: 'px' });

/** `{space.12}`처럼 적은 간격 토큰의 값. */
const spaceOf = (token: unknown) =>
  space[String(token).replace(/^\{space\.(\d+)\}$/, 's$1') as keyof typeof space];

/** `{color.calendar.level.good}`처럼 적은 색 토큰의 밝은 테마 값. */
const colorOf = (token: string) =>
  lightColors[
    token
      .slice('{color.'.length, -1)
      .replace(/[.-](\w)/g, (_, letter: string) => letter.toUpperCase()) as keyof typeof lightColors
  ];

test('day-cell: 크기, 도장 자리, 흐림, 글자 상한', () => {
  const { parts, states, a11y } = specOf('day-cell');
  expect(parts.container?.height).toEqual(px(dayCell.height));
  expect(parts.numberBox?.size).toEqual(px(dayCell.numberBox.size));
  expect(spaceOf(parts.numberBox?.marginTop)).toBe(dayCell.numberBox.top);
  expect(parts.lunar?.fontSize).toEqual(px(dayCell.lunarFontSize));
  expect(parts.eventDot?.size).toEqual(px(dayCell.dotSize));
  for (const seal of [parts.diarySeal, parts.todayOutline]) {
    expect(seal).toMatchObject({ size: px(sealSizes.cell), position: 'number-box-center' });
  }
  expect(states.outsideMonth?.parts?.number?.opacity).toBe(dayCell.outsideMonthOpacity);
  expect(a11y.textScaleMax).toBe(dayCell.textScale.max);
  expect(a11y.minTarget).toBeLessThanOrEqual(dayCell.height);
});

test('day-cell: 겹치는 차례와 길흉 색', () => {
  const { layers, luckFill } = specOf('day-cell').parts;
  // day-cell.test.tsx가 그린 차례를 확인합니다.
  expect(layers?.order).toEqual([
    'luck-fill',
    'diary-seal',
    'today-outline',
    'number',
    'selected-underline',
    'event-dot',
  ]);
  const { great, good, caution, neutral } = luckFill as Record<string, string>;
  expect(neutral).toBe('transparent');
  expect(dayLuckColors(lightColors)).toEqual({
    great: colorOf(great ?? ''),
    good: colorOf(good ?? ''),
    caution: colorOf(caution ?? ''),
  });
});

test('calendar-month: 머리, 요일, 격자', () => {
  const { parts, a11y } = specOf('calendar-month');
  for (const side of ['prev', 'next']) {
    expect(parts.header?.[side]).toMatchObject({
      weight: 'light',
      target: px(calendarMonth.headerTarget),
    });
  }
  expect(parts.weekdays?.height).toEqual(px(calendarMonth.weekdaysHeight));
  expect(parts.grid).toMatchObject({
    columns: calendarMonth.columns,
    rowGap: px(calendarMonth.gap),
    columnGap: px(calendarMonth.gap),
    cell: 'day-cell',
  });
  expect(a11y.minTarget).toBe(calendarMonth.headerTarget);
});

test('calendar-month: 범례와 규칙 입구(V129)', () => {
  const { legend, ruleEntry } = specOf('calendar-month').parts;
  expect(legend).toMatchObject({
    items: legendLevels,
    swatch: { size: px(LEGEND_SWATCH_SIZE), radius: '{radius.xs}' },
  });
  expect(ruleEntry).toMatchObject({
    minTarget: px(MIN_TARGET),
    openState: { element: 'open.ring' },
  });
});

test('calendar-month: 달력 탭을 다시 누르면 시트는 열지 않고 초점만 옮깁니다(V127)', () => {
  const { todayReselect } = specOf('calendar-month').states;
  expect(todayReselect?.steps?.at(-1)).toBe('그날 시트는 열지 않음');
  expect(todayReselect?.a11y).toContain('오늘 칸으로 옮김');
  expect(todayReselect?.a11y).toContain('새 문구 없음');
});

test('event-row: 그날 목록의 줄(V107)', () => {
  const { timeColumn, row, memo, allDay, chevron } = variantOf('event-row', 'list');
  expect(timeColumn).toMatchObject({
    width: px(eventRow.timeColumn.width),
    fontWeight: Number(eventRow.timeWeight),
    fg: '{color.text.primary}',
  });
  expect(row).toMatchObject({
    minHeight: px(eventRow.minHeight),
    align: 'first-line',
    divider: { element: 'list.divider' },
  });
  expect(spaceOf(row?.paddingY)).toBe(eventRow.listPaddingY);
  expect(memo).toMatchObject({ maxLines: 1, overflow: 'ellipsis', whenEmpty: 'hide' });
  expect(spaceOf(memo?.marginTop)).toBe(eventRow.memoGap);
  expect(allDay).toMatchObject({ element: 'tag.status', slot: 'day-sheet.event.all-day' });
  expect(chevron).toMatchObject({ icon: 'caret-right', weight: 'light', size: '{size.icon.16}' });
  expect(specOf('event-row').a11y.minTarget).toBe(eventRow.minHeight);
});

test('event-row: 요약을 두 줄로 내리는 기준과 불러오는 중 줄 수', () => {
  const { twoLines } = variantOf('event-row', 'summary');
  expect(twoLines?.when).toContain(`본문 글자 ${String(eventRow.minTitleChars)}개 폭`);
  expect(specOf('event-row').states.loading?.skeleton).toMatchObject([
    { variant: 'summary', lines: 1 },
    { variant: 'list', rows: eventRow.skeletonRows },
  ]);
});

test('fortune-verdict: 막대와 표시', () => {
  const { track, marker } = specOf('fortune-verdict').parts;
  const { scoreLimit } = fortuneVerdict;
  expect(track).toMatchObject({
    height: px(fortuneVerdict.trackHeight),
    gradient: '{color.verdict.track}',
    endInset: 'marker-radius',
  });
  expect(marker).toMatchObject({
    size: px(fortuneVerdict.marker.size),
    border: { width: px(fortuneVerdict.marker.borderWidth) },
    position: { clamp: [-scoreLimit, scoreLimit] },
  });
});

test('fortune-verdict: 접힘과 펼침(V108)', () => {
  const { parts, states, a11y } = specOf('fortune-verdict');
  const { minHeight, marginTop, iconGap } = fortuneVerdict.toggle;
  expect(parts.card?.pressable).toMatchObject({ pattern: 'press.ink', minTarget: minHeight });
  expect(parts.rows?.visibleWhen).toBe('expanded');
  expect(spaceOf(parts.rows?.marginTop)).toBe(fortuneVerdict.rowsGap);
  const { toggle } = parts;
  expect(toggle).toMatchObject({
    minHeight,
    icon: {
      collapsed: 'caret-down',
      expanded: 'caret-up',
      weight: 'regular',
      size: 'adjacent-text',
    },
  });
  expect(spaceOf(toggle?.marginTop)).toBe(marginTop);
  expect(spaceOf((toggle?.icon as { gap: string }).gap)).toBe(iconGap);
  expect(states.collapsed?.initial).toBe(true);
  for (const id of ['noBreakdown', 'noItems']) {
    expect(states[id]).toMatchObject({ pressable: false, parts: { toggle: { visible: false } } });
  }
  expect(states.loading).toMatchObject({
    skeleton: [{ bone: 'track' }],
    parts: { toggle: { visible: false } },
  });
  expect(a11y.toggle).toMatchObject({ role: 'button', expandedState: true });
});

test('fortune-verdict: 접힘 안내는 매개변수 없는 "내역 보기"입니다', () => {
  const { collapsed, expanded } = specOf('fortune-verdict').parts.toggle?.label as {
    collapsed: string;
    expanded: string;
  };
  expect(collapsed).toContain('day-sheet.verdict.expand');
  expect(collapsed).toContain('매개변수 없음');
  expect(expanded).toContain('day-sheet.verdict.collapse');
  expect(messagesByLanguage.ko.daySheetVerdictExpand).toBe('내역 보기');
});

test('score-row: 줄, 부호, 점', () => {
  const { row, sign, dots } = specOf('score-row').parts;
  const codeOf = (text: string) =>
    `U+${(text.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
  expect(row?.minHeight).toEqual(px(scoreRow.minHeight));
  expect(sign?.glyphs).toEqual({ plus: codeOf(scoreSigns.plus), minus: codeOf(scoreSigns.minus) });
  expect(dots).toMatchObject({ size: px(scoreRow.dotSize), max: scoreRow.maxDots });
  expect(spaceOf(dots?.gap)).toBe(scoreRow.dotGap);
  expect(variantOf('score-row', 'rule').row?.minHeight).toBe('none');
});
