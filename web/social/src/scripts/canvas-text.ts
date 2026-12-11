// canvas에 그리는 글을 자리에 맞추는 순수 함수(design v2.md 2절 넘침 규칙을 measureText로 따름).
// 재는 함수를 받아 브라우저 없이도 단위 테스트합니다.

/** 글 폭을 잽니다. */
export type Measure = (text: string) => number;
/** 글꼴 크기(px)를 받아 글 폭을 잽니다. */
export type MeasureAt = (text: string, size: number) => number;

const ELLIPSIS = "…";
/** 꺾을 수 있는 공백(U+00A0 줄바꿈 없는 공백은 뺌). */
export const BREAKABLE_SPACE = /[^\S\u00a0]+/u;

/** 띄어쓰기 단위로 maxWidth 안에 줄을 모두 나눕니다(구 묶음 덩어리는 한 단어, 한 단어가 넘치면 글자 단위). */
export function wrapAll(measure: Measure, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  const push = (): void => {
    if (line !== "") lines.push(line);
    line = "";
  };
  // 줄바꿈 구 묶음(U+00A0으로 이은 덩어리, design v2.md 6절)은 한 단어로 봅니다.
  for (const word of text.split(BREAKABLE_SPACE).filter(Boolean)) {
    const candidate = line === "" ? word : `${line} ${word}`;
    if (measure(candidate) <= maxWidth) {
      line = candidate;
      continue;
    }
    push();
    if (measure(word) <= maxWidth) {
      line = word;
      continue;
    }
    for (const char of word) {
      if (line !== "" && measure(line + char) > maxWidth) push();
      line += char;
    }
  }
  push();
  return lines;
}

/** 띄어쓰기 단위로 maxWidth 안에 줄을 나눕니다(한 단어가 넘치면 글자 단위). 최대 maxLines줄. */
export function wrapText(measure: Measure, text: string, maxWidth: number, maxLines: number): string[] {
  return wrapAll(measure, text, maxWidth).slice(0, maxLines);
}

/** 한 줄이 maxWidth를 넘으면 끝을 잘라 말줄임표를 붙입니다(CSS text-overflow: ellipsis와 같음). */
export function ellipsize(measure: Measure, text: string, maxWidth: number): string {
  if (measure(text) <= maxWidth) return text;
  return forceEllipsis(measure, text, maxWidth);
}

/** 뒤에 글이 더 있는 끝 줄: 말줄임표까지 maxWidth 안에 들게 자릅니다. */
function forceEllipsis(measure: Measure, text: string, maxWidth: number): string {
  const chars = [...text];
  while (chars.length > 0 && measure(`${chars.join("").trimEnd()}${ELLIPSIS}`) > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}${ELLIPSIS}`;
}

/** 줄 수까지 꺾고, 넘치면 끝 줄을 말줄임(CSS -webkit-line-clamp와 같음). */
export function clampLines(measure: Measure, text: string, maxWidth: number, maxLines: number): string[] {
  if (maxLines === 1) return [ellipsize(measure, text.trim(), maxWidth)];
  const lines = wrapAll(measure, text, maxWidth);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept.pop() ?? "";
  return [...kept, forceEllipsis(measure, last, maxWidth)];
}

/** 같은 줄 수에서 줄 길이가 고르게 되는 가장 좁은 폭으로 꺾습니다(CSS text-wrap: balance와 같은 균형 꺾기). */
export function balanceLines(measure: Measure, text: string, maxWidth: number): string[] {
  const greedy = wrapAll(measure, text, maxWidth);
  if (greedy.length <= 1) return greedy;
  let low = 0;
  let high = maxWidth;
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;
    if (wrapAll(measure, text, middle).length <= greedy.length) high = middle;
    else low = middle;
  }
  return wrapAll(measure, text, high);
}

export interface FittedText {
  readonly size: number;
  readonly lines: readonly string[];
}

export interface FitRule {
  /** 줄 폭(px). */
  readonly width: number;
  /** 최대 줄 수. */
  readonly lines: number;
  /** 처음 크기(px). */
  readonly size: number;
  /** 줄일 수 있는 가장 작은 크기(px). 없으면 줄이지 않음(`wrap`). */
  readonly min?: number;
  /** 줄을 고르게 꺾음. */
  readonly balance?: boolean;
}

/**
 * design v2.md 2절 넘침 규칙: 줄 수 안에 들 때까지 1px씩 min까지 줄이고(`shrink`, `wrap-shrink`),
 * 그래도 넘치면 min 크기에서 끝 줄 말줄임(`wrap`은 min이 없어 처음 크기 그대로).
 */
export function fitText(measureAt: MeasureAt, text: string, rule: FitRule): FittedText {
  const min = rule.min ?? rule.size;
  for (let size = rule.size; size >= min; size--) {
    const measure: Measure = (value) => measureAt(value, size);
    const lines = wrapAll(measure, text, rule.width);
    const fitsOneLine = rule.lines > 1 || measure(text.trim()) <= rule.width;
    if (lines.length <= rule.lines && fitsOneLine) {
      return { size, lines: rule.balance === true ? balanceLines(measure, text, rule.width) : rule.lines === 1 ? [text.trim()] : lines };
    }
  }
  return { size: min, lines: clampLines((value) => measureAt(value, min), text, rule.width, rule.lines) };
}
