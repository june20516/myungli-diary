import { motion } from '../tokens/gen/tokens';

import type { MotionPrefs } from './motion-prefs';

/** `Easing.bezier`의 인자. */
export type Curve = readonly [number, number, number, number];

export interface InteractionPattern {
  /** 명세 id(`interaction.json`). */
  readonly id: string;
  readonly duration: number;
  readonly curve: Curve;
  /**
   * 동작 줄이기 규칙. `opacity-only`는 투명도만 바꾸고, `instant`는 바로 끝 값이 되고, `replace`는 그리지 않고
   * 명세의 `reduceMotionAlternative` 요소로 대신합니다.
   */
  readonly reduceMotion: 'opacity-only' | 'instant' | 'replace';
  /** 저사양 기기 규칙. */
  readonly lowEnd: 'same' | 'opacity-only' | 'no-blur';
}

/** 공통 상호작용 패턴(`interaction.json`). 컴포넌트는 이 패턴만 씁니다. */
export const patterns = {
  /** 먹 번짐: 모든 눌림. `InkPressable`이 그립니다. */
  pressInk: {
    id: 'press.ink',
    duration: motion.stamp,
    curve: motion.seep,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 스밈 나타남: 토스트, 배너, 확인 창, 풀이 내용. */
  appearSeep: {
    id: 'appear.seep',
    duration: motion.medium,
    curve: motion.seep,
    reduceMotion: 'opacity-only',
    lowEnd: 'opacity-only',
  },
  /** 스밈 사라짐. */
  disappearSeep: {
    id: 'disappear.seep',
    duration: motion.short,
    curve: motion.standard,
    reduceMotion: 'opacity-only',
    lowEnd: 'opacity-only',
  },
  /** 스밈 이동: segmented와 탭의 선택 표시. */
  selectSeepSlide: {
    id: 'select.seep-slide',
    duration: motion.select,
    curve: motion.seep,
    reduceMotion: 'opacity-only',
    lowEnd: 'opacity-only',
  },
  /** 먹 숨쉬기: skeleton, 버튼 처리 중 점. */
  loadingBreathe: {
    id: 'loading.breathe',
    duration: motion.breathe,
    curve: motion.standard,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 낙관 도장이 찍히고 배어듦. */
  sealStamp: {
    id: 'seal.stamp',
    duration: motion.stamp,
    curve: motion.seep,
    reduceMotion: 'opacity-only',
    lowEnd: 'no-blur',
  },
  /** 낙관 도장이 번지며 지워짐. */
  sealErase: {
    id: 'seal.erase',
    duration: motion.short,
    curve: motion.standard,
    reduceMotion: 'opacity-only',
    lowEnd: 'opacity-only',
  },
  /** 펼침 밑줄: 가운데에서 좌우로 자람. */
  markUnderlineGrow: {
    id: 'mark.underline-grow',
    duration: motion.long,
    curve: motion.seep,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 화면 이동: 새 화면이 오른쪽에서 조금 밀려 들어오며 나타남(V67). */
  pagePush: {
    id: 'page.push',
    duration: motion.pageDuration,
    curve: motion.pageEasing,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 탭 전환: 앞 화면과 새 화면이 겹치며 투명도만 바뀜(V104). */
  tabSwitch: {
    id: 'tab.switch',
    duration: motion.short,
    curve: motion.standard,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 시트가 아래에서 올라옴. */
  sheetEnter: {
    id: 'sheet.enter',
    duration: motion.long,
    curve: motion.enter,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 시트가 아래로 내려감. */
  sheetExit: {
    id: 'sheet.exit',
    duration: motion.medium,
    curve: motion.exit,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 시트가 깊어질 때 새 시트가 위에 쌓임(V110). */
  sheetStack: {
    id: 'sheet.stack',
    duration: motion.long,
    curve: motion.enter,
    reduceMotion: 'opacity-only',
    lowEnd: 'same',
  },
  /** 열린 근거와 해석 글자 위로 그라데이션 띠가 지나감(V112). */
  unlockGlint: {
    id: 'unlock.glint',
    duration: motion.glint,
    curve: motion.standard,
    reduceMotion: 'replace',
    lowEnd: 'same',
  },
  /** 입력 포커스 테두리. */
  focusRing: {
    id: 'focus.ring',
    duration: motion.short,
    curve: motion.standard,
    reduceMotion: 'instant',
    lowEnd: 'same',
  },
} as const satisfies Record<string, InteractionPattern>;

/** 패턴의 숫자 값. 시간과 거리의 단위는 ms와 dp이고, 흐림은 표준편차입니다. */
export const patternValues = {
  ink: {
    alpha: 0.12,
    /** 반지름의 이 비율까지 같은 진하기이고 그 밖은 흐려집니다. */
    solidUntil: 0.7,
    release: { duration: motion.long, curve: motion.seep, scale: 1.15 },
  },
  appear: { blur: 8 },
  select: {
    distance: 0.15,
    blur: 6,
    incomingScale: 0.92,
    outgoing: { duration: motion.fade, curve: motion.standard, scale: 1.06 },
  },
  breathe: { minOpacity: 0.55, stagger: 150 },
  stamp: {
    /** 첫 구간이 끝나는 진행. */
    split: 0.35,
    press: { curve: motion.stampPress, scale: 1.2, opacity: 0.55, blur: [3, 1.5] },
    settle: { curve: motion.seep },
  },
  erase: { blur: 5 },
  scrim: { duration: motion.fade, curve: motion.standard },
  stack: { sheetBrightness: 0.92, peekHeight: 14 },
  glint: { interval: 10_000, bandWidth: 0.3, bandAngle: 100 },
  focus: { width: [1, 2] },
} as const;

/** 대체 규칙을 적용한 뒤 패턴이 쓸 수 있는 효과. */
export type MotionMode = 'full' | 'no-blur' | 'opacity-only';

export function motionModeOf(
  { lowEnd }: InteractionPattern,
  prefs: Pick<MotionPrefs, 'reduceMotion' | 'lowEnd'>,
): MotionMode {
  if (prefs.reduceMotion) return 'opacity-only';
  return prefs.lowEnd && lowEnd !== 'same' ? lowEnd : 'full';
}

/** 패턴이 걸리는 시간. 동작 줄이기에서 `instant` 패턴이면 0입니다. */
export const patternDuration = (
  { duration, reduceMotion }: InteractionPattern,
  prefs: Pick<MotionPrefs, 'reduceMotion'>,
): number => (prefs.reduceMotion && reduceMotion === 'instant' ? 0 : duration);
