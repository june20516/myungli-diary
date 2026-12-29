import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { checkDist } from "../src/check/dist.ts";
import { FAKE_MARK } from "../src/fake-mark.ts";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "toss-dist-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<title>명리일기</title>");
});
afterEach(() => { rmSync(dir, { recursive: true }); });

const script = (text: string) => { writeFileSync(join(dir, "assets/app.js"), text); };

test("깨끗한 묶음은 문제가 없음(server와 법적 문서 주소는 괜찮음)", () => {
  script('fetch("https://api.myungli-diary.app/v1");open("https://myungli-diary.app/legal/privacy")');
  expect(checkDist(dir)).toEqual([]);
});

test.each([
  ["가짜 연결부", FAKE_MARK],
  ["App Store 주소", "https://apps.apple.com/app/id1"],
  ["Google Play 주소", "https://play.google.com/store/apps"],
  ["우리 웹 주소", "https://myungli-diary.app/get"],
  ["우리 웹 주소", "https://social.myungli-diary.app/"],
])("%s가 있으면 문제", (name, text) => {
  script(`x("${text}")`);
  expect(checkDist(dir)).toEqual([expect.stringContaining(name)]);
});

test("HTML의 iframe과 D93 글자는 문제", () => {
  writeFileSync(join(dir, "index.html"), "<title>명리 · 일기</title><iframe></iframe>");
  expect(checkDist(dir)).toEqual([expect.stringContaining("iframe"), expect.stringContaining("D93")]);
});

test("index.html이 없으면 문제", () => {
  rmSync(join(dir, "index.html"));
  expect(checkDist(dir)).toEqual([expect.stringContaining("index.html")]);
});
