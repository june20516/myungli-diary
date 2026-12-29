import { expect, test } from "vitest";
import { releaseEnvProblems } from "../src/check/release.ts";

const RELEASE = { TOSS_APP_NAME: "real-app", VITE_SERVER_ORIGIN: "https://api.myungli-diary.app", VITE_PRODUCT_SKU: "sku" };

test("로컬 이름이면 묻지 않고, 다 적었으면 통과(staging server도 됨)", () => {
  expect(releaseEnvProblems({})).toEqual([]);
  expect(releaseEnvProblems(RELEASE)).toEqual([]);
  expect(releaseEnvProblems({ ...RELEASE, VITE_SERVER_ORIGIN: "https://api-staging.myungli-diary.app" })).toEqual([]);
});

test.each([
  ["VITE_SERVER_ORIGIN", undefined],
  ["VITE_SERVER_ORIGIN", "http://api.myungli-diary.app"],
  ["VITE_SERVER_ORIGIN", "https://api.example.com"],
  ["VITE_PRODUCT_SKU", undefined],
  ["VITE_PRODUCT_SKU", ""],
])("%s가 %s면 거절", (name, value) => {
  expect(releaseEnvProblems({ ...RELEASE, [name]: value })).toEqual([expect.stringContaining(name)]);
});
