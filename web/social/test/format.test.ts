import { expect, test } from "vitest";
import { stampValue } from "../src/scripts/format.ts";

test.each([
  [4.85, "4.9"],
  [2.25, "2.3"],
  [0.45, "0.5"],
  [1.35, "1.4"],
  [0, "0.0"],
  [10.5, "10.5"],
  [0.04, "0.0"],
])("%f → %s", (weight, text) => {
  expect(stampValue(weight)).toBe(text);
});
