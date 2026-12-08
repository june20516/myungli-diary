import { defineConfig, devices } from "@playwright/test";

/** Firebase Hosting 에뮬레이터 주소(web/firebase.json). 흔한 포트를 피합니다. */
export const BASE_URL = "http://127.0.0.1:47291";
/** 두 번째 사이트(social)는 에뮬레이터가 이 포트에 띄웁니다(hub 47292, logging 47293을 피해 고름, 에뮬레이터 출력으로 확인). */
export const SOCIAL_URL = "http://127.0.0.1:47296";

export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  reporter: process.env.CI === undefined ? "list" : [["list"], ["html", { outputFolder: "../playwright-report", open: "never" }]],
  projects: [
    { name: "landing", testMatch: "landing.spec.ts", use: { ...devices["Desktop Chrome"], baseURL: BASE_URL } },
    { name: "social", testMatch: ["social.spec.ts", "social-resolution.spec.ts", "social-noscript.spec.ts"], use: { ...devices["Pixel 7"], baseURL: SOCIAL_URL } },
  ],
});
