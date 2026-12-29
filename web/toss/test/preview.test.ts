import { expect, test } from "vitest";
import { assertPreviewOrigin } from "../src/check/preview.ts";

test.each(["https://social.staging.myungli-diary.app", "http://127.0.0.1:47296"])("%s에는 만듦", (origin) => {
  expect(() => { assertPreviewOrigin(origin); }).not.toThrow();
});

test.each([undefined, "", "https://social.myungli-diary.app", "https://myungli-diary.app"])("%s에는 만들지 않음", (origin) => {
  expect(() => { assertPreviewOrigin(origin); }).toThrow("staging과 로컬에만");
});
