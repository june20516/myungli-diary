// 쪽지 그림 9칸 늘이기(CSS `border-image-slice <slice> fill; border-image-width <border>; repeat stretch`와 같은 나눔).
// OG(sharp)와 저장 그림(브라우저 canvas)이 함께 쓰므로 Node API를 쓰지 않습니다.

export interface Size {
  readonly w: number;
  readonly h: number;
}

export interface Rect extends Size {
  readonly x: number;
  readonly y: number;
}

/** 원본에서 잘라(s) 대상에 그릴(d) 사각형 하나. */
export interface SliceRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
  readonly dx: number;
  readonly dy: number;
  readonly dw: number;
  readonly dh: number;
}

/** 한 축의 세 칸(앞 테두리, 가운데, 뒤 테두리): 원본 [시작, 길이]와 대상 [시작, 길이]. */
interface AxisSpan {
  readonly source: readonly [start: number, length: number];
  readonly target: readonly [start: number, length: number];
}

function axisSpans(sourceLength: number, slice: number, targetStart: number, targetLength: number, border: number): readonly AxisSpan[] {
  return [
    { source: [0, slice], target: [targetStart, border] },
    { source: [slice, sourceLength - 2 * slice], target: [targetStart + border, targetLength - 2 * border] },
    { source: [sourceLength - slice, slice], target: [targetStart + targetLength - border, border] },
  ];
}

/**
 * 원본 src를 가장자리 slice px에서 아홉 칸으로 나눠, 대상 dst에 테두리 border px로 늘려 그릴 사각형 아홉(왼쪽 위부터 행 순서).
 * 모서리 넷은 slice 정사각을 border 정사각으로 옮기고(비율 그대로), 변 넷은 한 방향으로만, 가운데는 두 방향으로 늘립니다.
 */
export function nineSliceRects(src: Size, slice: number, dst: Rect, border: number): readonly SliceRect[] {
  if (src.w <= 2 * slice || src.h <= 2 * slice) throw new Error(`원본 ${src.w}x${src.h}이 slice ${slice}의 두 배보다 작음`);
  if (dst.w < 2 * border || dst.h < 2 * border) throw new Error(`대상 ${dst.w}x${dst.h}이 테두리 ${border}의 두 배보다 작음`);
  const columns = axisSpans(src.w, slice, dst.x, dst.w, border);
  const rows = axisSpans(src.h, slice, dst.y, dst.h, border);
  return rows.flatMap(({ source: [sy, sh], target: [dy, dh] }) =>
    columns.map(({ source: [sx, sw], target: [dx, dw] }) => ({ sx, sy, sw, sh, dx, dy, dw, dh })),
  );
}
