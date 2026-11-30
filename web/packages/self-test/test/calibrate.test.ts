import { describe, expect, test } from "vitest";
import { calibrate, drawSamples, unevenness } from "../src/index.ts";
import { MODEL } from "./model.ts";

describe("calibrate", () => {
  test("보정값이 두 경우 분포의 고르지 않음을 줄이고, 같은 seed면 같은 값", () => {
    const zero = { groupBias: {}, resultBias: {} };
    const first = calibrate(MODEL, { runs: 2000, seed: 11, sweeps: 2 });
    const samples = drawSamples(MODEL, 2000, 11);
    expect(unevenness(MODEL, samples, first)).toBeLessThan(unevenness(MODEL, samples, zero));
    expect(calibrate(MODEL, { runs: 2000, seed: 11, sweeps: 2 })).toEqual(first);
  });
});
