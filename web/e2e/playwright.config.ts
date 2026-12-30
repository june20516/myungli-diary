import { defineConfig, devices } from "@playwright/test";
import { ARTIFACT_PORT } from "./artifact-server.ts";

/** Firebase Hosting 에뮬레이터 주소(web/firebase.json). 흔한 포트를 피합니다. */
export const BASE_URL = "http://127.0.0.1:47291";
/** 두 번째 사이트(social)는 에뮬레이터가 이 포트에 띄웁니다(hub 47292, logging 47293을 피해 고름, 에뮬레이터 출력으로 확인). */
export const SOCIAL_URL = "http://127.0.0.1:47296";

/**
 * 시험용 Chrome이 바깥으로 요청하지 않게 합니다. Chrome은 연 페이지와 상관없이 Google에도 요청을 보냅니다.
 * "없는 주소"의 표기는 ^NOTFOUND입니다(Chromium net/dns/mapped_host_resolver.cc). 오래된 문서의 ~NOTFOUND는 그 이름을 실제 DNS에 묻습니다.
 */
const LOCAL_ONLY = "--host-resolver-rules=MAP * ^NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1";

export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  // 테스트마다 새 context라 서로 상태를 나누지 않습니다. 파일 안의 테스트도 나눠 돌려 social 파일 하나가 길게 혼자 도는 것을 막습니다.
  fullyParallel: true,
  // 기본(코어 절반)보다 늘려 8코어에서 6. e2e 103개 기준 4.2분 → 1.4분(#speedup 측정).
  workers: "75%",
  reporter: process.env.CI === undefined ? "list" : [["list"], ["html", { outputFolder: "../playwright-report", open: "never" }]],
  // 문장 검토 도구 artifact 흉내 서버(#1622). Hosting 에뮬레이터와 따로 web/.local/review-artifact/를 냅니다.
  // 랜딩만 빌드하면 그 폴더가 없어 404를 내므로, 주소가 아니라 포트가 열렸는지로 준비를 봅니다.
  webServer: { command: "node e2e/artifact-server.ts", port: ARTIFACT_PORT, reuseExistingServer: true, cwd: ".." },
  use: { launchOptions: { args: [LOCAL_ONLY] } },
  projects: [
    { name: "landing", testMatch: ["landing.spec.ts", "legal.spec.ts", "local-only.spec.ts"], use: { ...devices["Desktop Chrome"], baseURL: BASE_URL } },
    { name: "review-artifact", testMatch: "review-artifact.spec.ts", use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${ARTIFACT_PORT}` } },
    { name: "toss", testMatch: ["toss.spec.ts", "toss-buy.spec.ts", "toss-after.spec.ts", "toss-report.spec.ts", "toss-report-late.spec.ts", "toss-save.spec.ts", "toss-story.spec.ts", "toss-money.spec.ts", "local-only.spec.ts"], use: { ...devices["Pixel 7"], baseURL: SOCIAL_URL } },
    { name: "social", testMatch: ["social.spec.ts", "social-resolution.spec.ts", "social-resolution-v2.spec.ts", "social-hobby-v2.spec.ts", "social-quiz-v2-aq2.spec.ts", "social-quiz-v2-aq5.spec.ts", "social-quiz-v2-aq6.spec.ts", "social-quiz-v2-app-inline.spec.ts", "social-quiz-v2-pair-share.spec.ts", "social-noscript.spec.ts", "local-only.spec.ts"], use: { ...devices["Pixel 7"], baseURL: SOCIAL_URL } },
  ],
});
