import { describe, expect, test } from "vitest";
import { compatibility, compatibilityBand, fnv1a32, rawCompatibility, type ResultProfile } from "../src/index.ts";
import { RESULTS } from "./model.ts";

describe("fnv1a32", () => {
  test("표준 시험값", () => {
    expect(fnv1a32("")).toBe(2166136261);
    expect(fnv1a32("a")).toBe(3826002220);
    expect(fnv1a32("foobar")).toBe(0xbf9cf968);
  });
  test("한글은 UTF-8 바이트로", () => {
    expect(fnv1a32("가")).toBe(fnv1a32("\u{AC00}"));
    expect(fnv1a32("가")).not.toBe(fnv1a32("\u0000"));
  });
});

describe("rawCompatibility", () => {
  const byId = (id: string): ResultProfile => {
    const found = RESULTS.find((result) => result.id === id);
    if (!found) throw new Error(id);
    return found;
  };
  test("같으면 1, 모든 축과 얻는 것이 반대면 0", () => {
    expect(rawCompatibility(byId("a1"), byId("b1"))).toBe(1);
    expect(rawCompatibility(byId("a1"), byId("a2"))).toBe(0);
  });
});

describe("compatibility", () => {
  test("순서를 바꿔도 같고 1~99", () => {
    for (const a of RESULTS) {
      for (const b of RESULTS) {
        const value = compatibility(RESULTS, a.id, b.id);
        expect(value).toBe(compatibility(RESULTS, b.id, a.id));
        expect(value).toBeGreaterThanOrEqual(1);
        expect(value).toBeLessThanOrEqual(99);
        expect(Number.isInteger(value)).toBe(true);
      }
    }
  });
  test("모르는 id면 throw", () => {
    expect(() => compatibility(RESULTS, "a1", "zz")).toThrow();
  });
});

describe("compatibilityBand", () => {
  test.each([
    [1, 0],
    [24, 0],
    [25, 1],
    [49, 1],
    [50, 2],
    [74, 2],
    [75, 3],
    [99, 3],
  ])("%i → %i", (percent, band) => {
    expect(compatibilityBand(percent)).toBe(band);
  });
});
