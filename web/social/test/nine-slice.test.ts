import { describe, expect, test } from "vitest";
import { nineSliceRects, type SliceRect } from "../src/draw/nine-slice.ts";

const SRC = { w: 365, h: 375 };
const DST = { x: 470, y: 108, w: 674, h: 456 };

/** 대상 사각형의 정수 칸마다 몇 조각이 덮는지 셉니다(조각 경계가 소수여도 칸 중심으로 판정). */
function coverage(rects: readonly SliceRect[], dst: typeof DST): number[] {
  const counts: number[] = [];
  for (let y = dst.y; y < dst.y + dst.h; y += 1) {
    for (let x = dst.x; x < dst.x + dst.w; x += 1) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      counts.push(rects.filter((rect) => cx >= rect.dx && cx < rect.dx + rect.dw && cy >= rect.dy && cy < rect.dy + rect.dh).length);
    }
  }
  return counts;
}

describe("nineSliceRects", () => {
  test("아홉 조각이 대상 사각형을 빈틈과 겹침 없이 덮음", () => {
    const rects = nineSliceRects(SRC, 118, DST, 120);
    expect(rects).toHaveLength(9);
    expect(new Set(coverage(rects, DST))).toEqual(new Set([1]));
  });

  test("원본도 빈틈과 겹침 없이 아홉 칸으로 나눔", () => {
    const rects = nineSliceRects(SRC, 118, DST, 120);
    const area = rects.reduce((sum, rect) => sum + rect.sw * rect.sh, 0);
    expect(area).toBe(SRC.w * SRC.h);
    expect(Math.min(...rects.map((rect) => rect.sx))).toBe(0);
    expect(Math.max(...rects.map((rect) => rect.sx + rect.sw))).toBe(SRC.w);
    expect(Math.max(...rects.map((rect) => rect.sy + rect.sh))).toBe(SRC.h);
  });

  test("모서리 넷은 원본 slice 정사각을 border 정사각으로 비율 그대로 옮김(늘리지 않음)", () => {
    const rects = nineSliceRects(SRC, 118, DST, 120);
    const corners = [rects[0], rects[2], rects[6], rects[8]];
    for (const corner of corners) {
      if (!corner) throw new Error("모서리 없음");
      expect([corner.sw, corner.sh, corner.dw, corner.dh]).toEqual([118, 118, 120, 120]);
    }
    expect(corners.map((corner) => [corner?.dx, corner?.dy])).toEqual([
      [470, 108],
      [470 + 674 - 120, 108],
      [470, 108 + 456 - 120],
      [470 + 674 - 120, 108 + 456 - 120],
    ]);
  });

  test("가운데 조각은 남은 원본을 남은 대상에 늘림", () => {
    const center = nineSliceRects(SRC, 118, DST, 120)[4];
    expect(center).toEqual({ sx: 118, sy: 118, sw: 365 - 236, sh: 375 - 236, dx: 590, dy: 228, dw: 674 - 240, dh: 456 - 240 });
  });

  test("대상이나 원본이 두 테두리보다 작으면 throw", () => {
    expect(() => nineSliceRects(SRC, 118, { x: 0, y: 0, w: 200, h: 400 }, 120)).toThrow();
    expect(() => nineSliceRects({ w: 200, h: 375 }, 118, DST, 120)).toThrow();
  });
});
