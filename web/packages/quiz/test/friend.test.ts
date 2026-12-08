import { describe, expect, test } from "vitest";
import { parseFriend } from "../src/index.ts";

const KNOWN = new Set(["hiking", "coding"]);

describe("parseFriend", () => {
  test.each([
    ["?with=hiking", "hiking"],
    ["with=coding", "coding"],
    ["?with=hiking&with=coding", "hiking"],
    ["?from=share&with=coding", "coding"],
    ["?with=unknown", null],
    ["?with=", null],
    ["?with=%20hiking", null],
    ["", null],
    ["?other=hiking", null],
  ])("%s → %s", (search, expected) => {
    expect(parseFriend(search, KNOWN)).toBe(expected);
  });
});
