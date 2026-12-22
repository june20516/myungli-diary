import type { components } from './gen/schema';

type RenderedText = components['schemas']['RenderedText'];
type Segment = components['schemas']['Segment'];
type Notice = components['schemas']['Notice'];

/** 문장 조각을 이은 평문. 용어 조각도 글자 그대로입니다. 스크린리더 라벨과 공유 이미지가 씁니다. */
export const plainTextOf = (text: RenderedText): string =>
  text.segments.map((segment) => segment.text).join('');

/** 평문이 비었거나 공백뿐인지. 빈 문장은 자리 없이 건너뜁니다(A22). */
export const isBlankText = (text: RenderedText): boolean => plainTextOf(text).trim() === '';

/** 배너에 보일 문장. 빈 문장이면 null이고 배너를 그리지 않습니다. */
export const noticeTextOf = (notice: Notice): string | null =>
  isBlankText(notice.text) ? null : plainTextOf(notice.text);

/**
 * 문장을 줄바꿈마다 나눕니다. 용어는 나뉜 조각마다 남고 빈 조각은 버립니다.
 * 원전 문장은 뜻, 원문, 출처를 줄 순서로 줍니다(D118 ③).
 */
export function linesOf(text: RenderedText): RenderedText[] {
  const lines: Segment[][] = [[]];
  for (const segment of text.segments) {
    segment.text.split('\n').forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part !== '') lines.at(-1)?.push({ ...segment, text: part });
    });
  }
  return lines.map((segments) => ({ segments }));
}
