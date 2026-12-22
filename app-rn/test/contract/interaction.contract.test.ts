import { readContract } from '../support/contract-files';

import { patterns, patternValues } from '@/design/interaction/patterns';
import { motion } from '@/design/tokens/gen/tokens';

interface Px {
  value: number;
}
interface PatternSpec {
  duration: string;
  easing: string;
  reduceMotion: string;
  lowEnd: string;
}
interface Frame {
  blur: Px;
  scale: number;
  opacity: number;
  offset: number;
  easing: string;
}

const { patterns: spec } = JSON.parse(
  readContract('docs/identity/design/components/interaction.json'),
) as { patterns: Record<string, PatternSpec> & Specs };

/** 숫자 값을 대조하는 패턴의 모양. */
interface Specs {
  'press.ink': PatternSpec & {
    ink: { alpha: number; solidUntil: number };
    release: { duration: string; easing: string; scale: number[] };
  };
  'appear.seep': PatternSpec & { from: Frame };
  'disappear.seep': PatternSpec & { to: Frame };
  'select.seep-slide': PatternSpec & {
    distance: number;
    incoming: { from: Frame };
    outgoing: { duration: string; easing: string; to: Frame };
  };
  'loading.breathe': PatternSpec & { opacity: number[]; stagger: Px };
  'seal.stamp': PatternSpec & { keyframes: [Frame, Frame, Frame] };
  'seal.erase': PatternSpec & { to: Frame };
  'sheet.enter': PatternSpec & { scrim: { duration: string; easing: string } };
  'sheet.exit': PatternSpec & { scrim: { duration: string; easing: string } };
  'sheet.stack': PatternSpec & {
    sheetBelow: { brightness: number; scale: number };
    screenBelow: { brightness: number; scale: number };
    peek: { height: Px };
  };
  'page.push': PatternSpec & { enter: { translateX: unknown[] }; below: string };
  'unlock.glint': PatternSpec & { interval: Px; band: { width: string; angle: number } };
  'focus.ring': PatternSpec & { from: { borderWidth: Px }; to: { borderWidth: Px } };
}

/** `{motion.duration.stamp}` 같은 참조의 토큰 값. */
function tokenOf(reference: string): unknown {
  const [, group, name = ''] = /^\{motion\.(\w+)\.([\w-]+)\}$/.exec(reference) ?? [];
  const key = name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
  const paged =
    key === 'page' ? { duration: 'pageDuration', easing: 'pageEasing' }[group ?? ''] : key;
  return motion[paged as keyof typeof motion];
}

test('패턴의 id, 시간, 곡선, 대체 규칙이 명세와 같습니다', () => {
  const actual = Object.values(patterns).map(({ id, ...pattern }) => [id, pattern]);
  const expected = Object.entries(spec).map(([id, pattern]) => [
    id,
    {
      duration: tokenOf(pattern.duration),
      curve: tokenOf(pattern.easing),
      reduceMotion: pattern.reduceMotion,
      lowEnd: pattern.lowEnd,
    },
  ]);

  expect(Object.fromEntries(actual)).toEqual(Object.fromEntries(expected));
});

test('패턴의 숫자 값이 명세와 같습니다', () => {
  const { ink, release } = spec['press.ink'];
  const { distance, incoming, outgoing } = spec['select.seep-slide'];
  const [start, middle, end] = spec['seal.stamp'].keyframes;
  const { interval, band } = spec['unlock.glint'];
  const { from, to } = spec['focus.ring'];

  expect(patternValues).toEqual({
    ink: {
      alpha: ink.alpha,
      solidUntil: ink.solidUntil,
      release: {
        duration: tokenOf(release.duration),
        curve: tokenOf(release.easing),
        scale: release.scale[1],
      },
    },
    appear: { blur: spec['appear.seep'].from.blur.value },
    select: {
      distance,
      blur: incoming.from.blur.value,
      incomingScale: incoming.from.scale,
      outgoing: {
        duration: tokenOf(outgoing.duration),
        curve: tokenOf(outgoing.easing),
        scale: outgoing.to.scale,
      },
    },
    breathe: {
      minOpacity: spec['loading.breathe'].opacity[0],
      stagger: spec['loading.breathe'].stagger.value,
    },
    stamp: {
      split: middle.offset,
      press: {
        curve: tokenOf(middle.easing),
        scale: start.scale,
        opacity: middle.opacity,
        blur: [start.blur.value, middle.blur.value],
      },
      settle: { curve: tokenOf(end.easing) },
    },
    erase: { blur: spec['seal.erase'].to.blur.value },
    scrim: {
      duration: tokenOf(spec['sheet.enter'].scrim.duration),
      curve: tokenOf(spec['sheet.enter'].scrim.easing),
    },
    stack: {
      sheetBrightness: spec['sheet.stack'].sheetBelow.brightness,
      peekHeight: spec['sheet.stack'].peek.height.value,
    },
    glint: {
      interval: interval.value,
      bandWidth: Number(/(\d+)%/.exec(band.width)?.[1]) / 100,
      bandAngle: band.angle,
    },
    focus: { width: [from.borderWidth.value, to.borderWidth.value] },
  });
  expect(spec['disappear.seep'].to.blur).toEqual(spec['appear.seep'].from.blur);
  expect(outgoing.to.blur).toEqual(incoming.from.blur);
  expect(spec['sheet.exit'].scrim).toMatchObject({
    duration: spec['sheet.enter'].scrim.duration,
    easing: spec['sheet.enter'].scrim.easing,
  });
});

test('쌓인 시트 뒤 화면은 그대로이고, 화면 이동은 새 화면만 24dp 움직입니다', () => {
  expect(spec['sheet.stack'].screenBelow).toMatchObject({ scale: 1, brightness: 1 });
  expect(spec['sheet.stack'].sheetBelow.scale).toBe(1);
  expect(spec['page.push']).toMatchObject({
    enter: { translateX: ['{motion.offset.page}', 0] },
    below: 'still',
  });
});
