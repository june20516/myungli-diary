import {
  appearFrame,
  breatheOpacity,
  disappearFrame,
  type Frame,
  inkFrame,
  inkRadius,
  pagePushFrame,
  scrimOpacity,
  sealEraseFrame,
  sealStampFrame,
  selectIncomingFrame,
  selectOutgoingFrame,
  sheetEnterFrame,
  sheetExitFrame,
  sheetStackFrame,
  tabSwitchProgress,
  underlineGrowFrame,
} from '@/design/interaction/frames';
import {
  type InteractionPattern,
  type MotionMode,
  motionModeOf,
  patternDuration,
  patterns,
} from '@/design/interaction/patterns';

const NORMAL = { reduceMotion: false, lowEnd: false };
const REDUCED = { reduceMotion: true, lowEnd: false };
const LOW_END = { reduceMotion: false, lowEnd: true };

const hasBlur = ({ blur }: Frame) => blur > 0;
const hasMotion = ({ scaleX, scaleY, shiftX, shiftY }: Frame) =>
  scaleX !== 1 || scaleY !== 1 || shiftX !== 0 || shiftY !== 0;

interface Row {
  name: string;
  pattern: InteractionPattern;
  frame: (progress: number, mode: MotionMode) => Frame;
  /** 기본과 저사양에서 흐림과 이동(크기 포함)이 있는지. 동작 줄이기에는 늘 없습니다. */
  normal: { blur: boolean; motion: boolean };
  lowEnd: { blur: boolean; motion: boolean };
  /** 끝났을 때 보이는지. */
  visibleAtEnd: boolean;
}

const none = { blur: false, motion: false };
const rows: Row[] = [
  {
    name: 'appear.seep',
    pattern: patterns.appearSeep,
    frame: appearFrame,
    normal: { blur: true, motion: false },
    lowEnd: none,
    visibleAtEnd: true,
  },
  {
    name: 'disappear.seep',
    pattern: patterns.disappearSeep,
    frame: disappearFrame,
    normal: { blur: true, motion: false },
    lowEnd: none,
    visibleAtEnd: false,
  },
  {
    name: 'select.seep-slide 새 표시',
    pattern: patterns.selectSeepSlide,
    frame: (progress, mode) => selectIncomingFrame(progress, mode, -1),
    normal: { blur: true, motion: true },
    lowEnd: none,
    visibleAtEnd: true,
  },
  {
    name: 'select.seep-slide 이전 표시',
    pattern: patterns.selectSeepSlide,
    frame: selectOutgoingFrame,
    normal: { blur: true, motion: true },
    lowEnd: none,
    visibleAtEnd: false,
  },
  {
    name: 'seal.stamp',
    pattern: patterns.sealStamp,
    frame: sealStampFrame,
    normal: { blur: true, motion: true },
    lowEnd: { blur: false, motion: true },
    visibleAtEnd: true,
  },
  {
    name: 'seal.erase',
    pattern: patterns.sealErase,
    frame: sealEraseFrame,
    normal: { blur: true, motion: false },
    lowEnd: none,
    visibleAtEnd: false,
  },
  {
    name: 'mark.underline-grow',
    pattern: patterns.markUnderlineGrow,
    frame: underlineGrowFrame,
    normal: { blur: false, motion: true },
    lowEnd: { blur: false, motion: true },
    visibleAtEnd: true,
  },
  {
    name: 'sheet.enter',
    pattern: patterns.sheetEnter,
    frame: sheetEnterFrame,
    normal: { blur: false, motion: true },
    lowEnd: { blur: false, motion: true },
    visibleAtEnd: true,
  },
];

describe.each(rows)('$name', ({ pattern, frame, normal, lowEnd, visibleAtEnd }) => {
  test.each([
    ['기본', NORMAL, normal],
    ['저사양', LOW_END, lowEnd],
    ['동작 줄이기', REDUCED, none],
  ])('%s에서 흐림과 이동의 유무, 끝 모습', (_, prefs, expected) => {
    const mode = motionModeOf(pattern, prefs);
    // 도장은 첫 구간(35%)에서만 크기가 바뀝니다.
    const middle = frame(0.2, mode);
    expect({ blur: hasBlur(middle), motion: hasMotion(middle) }).toEqual(expected);

    const end = frame(1, mode);
    expect(end.opacity).toBeCloseTo(visibleAtEnd ? 1 : 0, 3);
    expect(hasBlur(end) && visibleAtEnd).toBe(false);
  });
});

test('시트는 화면 아래에서 올라오고, 동작 줄이기면 제자리에서 사라집니다', () => {
  expect(sheetEnterFrame(0, 'full').shiftY).toBeCloseTo(1, 3);
  expect(sheetExitFrame(1, 'full')).toMatchObject({ shiftY: 1, opacity: 1 });
  expect(sheetExitFrame(1, 'opacity-only')).toMatchObject({ shiftY: 0, opacity: 0 });
});

test('새 선택 표시는 이전 표시 쪽에서 15%만큼 미끄러져 들어옵니다', () => {
  expect(selectIncomingFrame(0, 'full', -1).shiftX).toBeCloseTo(-0.15, 3);
  expect(selectIncomingFrame(0, 'full', 1).shiftX).toBeCloseTo(0.15, 3);
  expect(selectIncomingFrame(1, 'full', -1).shiftX).toBeCloseTo(0, 3);
});

test('이전 선택 표시는 280ms에 다 사라집니다', () => {
  expect(selectOutgoingFrame(280 / 340, 'full').opacity).toBeCloseTo(0, 3);
});

test('동작 줄이기에서 포커스 테두리는 바로 바뀌고 나머지 시간은 그대로입니다', () => {
  expect(patternDuration(patterns.focusRing, REDUCED)).toBe(0);
  expect(patternDuration(patterns.focusRing, NORMAL)).toBe(200);
  expect(patternDuration(patterns.appearSeep, REDUCED)).toBe(320);
  expect(patternDuration(patterns.tabSwitch, REDUCED)).toBe(200);
});

describe('loading.breathe', () => {
  test('0.55와 1 사이를 오가고, 돌아올 때 같은 곡선을 되짚습니다', () => {
    expect(breatheOpacity(0, 0)).toBeCloseTo(0.55, 3);
    expect(breatheOpacity(0.5, 0)).toBeCloseTo(1, 3);
    expect(breatheOpacity(0.8, 0)).toBeCloseTo(breatheOpacity(0.2, 0), 3);
  });

  test('다음 줄은 150ms 늦습니다', () => {
    expect(breatheOpacity(0.3, 1)).toBeCloseTo(breatheOpacity(0.3 - 150 / 3600, 0), 3);
    expect(breatheOpacity(0, 1)).toBeGreaterThan(0.55);
  });
});

describe('sheet.stack', () => {
  test('다 쌓이면 lift만큼 올라가고 덮개는 0.08입니다', () => {
    const { translateY, veilOpacity } = sheetStackFrame(1, 'full', { lift: 40, drag: 0 });
    expect(translateY).toBeCloseTo(-40, 3);
    expect(veilOpacity).toBeCloseTo(0.08, 3);
  });

  test('위 시트를 끌어 내린 만큼 제자리로 오고 덮개도 걷힙니다', () => {
    const { translateY, veilOpacity } = sheetStackFrame(1, 'full', { lift: 40, drag: 0.25 });
    expect(translateY).toBeCloseTo(-30, 3);
    expect(veilOpacity).toBeCloseTo(0.06, 3);
  });

  test('동작 줄이기면 바로 올라간 자리에 두고 덮개만 바뀝니다', () => {
    expect(sheetStackFrame(0, 'opacity-only', { lift: 40, drag: 0 }).translateY).toBe(0);
    const early = sheetStackFrame(0.1, 'opacity-only', { lift: 40, drag: 0.5 });
    expect(early.translateY).toBe(-40);
    expect(early.veilOpacity).toBeLessThan(0.08);
  });
});

test('시트 덮개는 280ms에 다 바뀝니다', () => {
  expect(scrimOpacity(0, 'enter')).toBeCloseTo(0, 3);
  expect(scrimOpacity(280 / 420, 'enter')).toBeCloseTo(1, 3);
  expect(scrimOpacity(0, 'exit')).toBeCloseTo(1, 3);
  expect(scrimOpacity(280 / 320, 'exit')).toBeCloseTo(0, 3);
});

test('화면 이동은 오른쪽에서 들어오고, 동작 줄이기면 투명도만 바뀝니다', () => {
  expect(pagePushFrame(0, 'full')).toEqual({ remaining: 1, opacity: 0 });
  expect(pagePushFrame(1, 'full')).toEqual({ remaining: 0, opacity: 1 });
  expect(pagePushFrame(0.3, 'opacity-only').remaining).toBe(0);
});

test('탭 전환은 0에서 1로 갑니다', () => {
  expect(tabSwitchProgress(0)).toBe(0);
  expect(tabSwitchProgress(1)).toBe(1);
});

describe('press.ink', () => {
  const size = { width: 100, height: 40 };

  test('다 자란 반지름은 누른 자리에서 가장 먼 모서리 거리 ÷ 0.7입니다', () => {
    expect(inkRadius(size, { x: 50, y: 20 })).toBeCloseTo(Math.hypot(50, 20) / 0.7, 3);
    expect(inkRadius(size, { x: 0, y: 0 })).toBeCloseTo(Math.hypot(100, 40) / 0.7, 3);
  });

  test('덜 자란 채 떼도 다 자란 크기의 1.15배까지 이어 자라며 사라집니다', () => {
    const at = (release: number) => inkFrame({ grow: 0.1, release }, 'full');
    expect(at(0.5).scale).toBeGreaterThan(at(0).scale);
    expect(at(1).scale).toBeCloseTo(1.15, 3);
    expect(at(0).opacity).toBeCloseTo(0.12, 3);
    expect(at(1).opacity).toBeCloseTo(0, 3);
  });

  test('동작 줄이기면 크기는 그대로이고 투명도만 바뀝니다', () => {
    expect(inkFrame({ grow: 0, release: 0 }, 'opacity-only')).toEqual({ scale: 1, opacity: 0 });
    expect(inkFrame({ grow: 1, release: 0 }, 'opacity-only').opacity).toBeCloseTo(0.12, 3);
  });
});
