// JavaScript가 꺼진 브라우저 안내(#1542): 두 셀프 테스트 시작 화면은 소개 아래에 켜 달라는 문장을 보이고, 켜진 브라우저에는 보이지 않습니다.
import { expect, test } from "@playwright/test";
import { testRoutes } from "../social/src/config/routes.ts";
import { TEST_ID as HOBBY_ID } from "../social/src/tests/new-year-hobby/client-data.ts";
import { loadNewYearHobby } from "../social/src/tests/new-year-hobby/load.ts";
import { TEST_ID as RESOLUTION_ID } from "../social/src/tests/new-year-resolution/client-data.ts";
import { loadNewYearResolution } from "../social/src/tests/new-year-resolution/load.ts";

const START_PAGES = [
  { name: "신년 취미", path: testRoutes(HOBBY_ID).testPath, text: loadNewYearHobby().ui.noScript },
  { name: "신년 목표", path: testRoutes(RESOLUTION_ID).testPath, text: loadNewYearResolution().ui.noScript },
];

test.describe("JavaScript 꺼짐", () => {
  test.use({ javaScriptEnabled: false });

  for (const { name, path, text } of START_PAGES) {
    test(`${name} 시작 화면에 켜 달라는 안내가 보임`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('[data-view="start"]').getByText(text, { exact: true })).toBeVisible();
    });
  }
});

test.describe("JavaScript 켜짐", () => {
  for (const { name, path, text } of START_PAGES) {
    test(`${name} 시작 화면에 안내가 보이지 않음`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('[data-view="start"] h1')).toBeVisible();
      await expect(page.getByText(text, { exact: true })).toBeHidden();
    });
  }
});
