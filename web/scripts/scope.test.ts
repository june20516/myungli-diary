import { expect, test } from "vitest";
import { scopeName, scopeOf } from "./scope.ts";

test.each([
  ["랜딩 코드", ["web/site/src/config/site.ts", "web/e2e/legal.spec.ts"], ["site"]],
  ["셀프 테스트 코드", ["web/social/src/config/site.ts", "web/e2e/quiz-v2.ts", "web/packages/saju/src/chart.ts"], ["social"]],
  ["두 사이트", ["web/site/src/config/site.ts", "web/social/src/config/site.ts"], ["site", "social"]],
  ["공용 패키지", ["web/packages/site-kit/src/d93.ts"], ["site", "social", "toss"]],
  ["Hosting 설정", ["web/firebase.json"], ["site", "social", "toss"]],
  ["lockfile", ["web/pnpm-lock.yaml"], ["site", "social", "toss"]],
  ["두 사이트가 쓰는 e2e 도구", ["web/e2e/fonts.ts"], ["site", "social"]],
  ["모든 시험이 같이 쓰는 설정", ["web/e2e/playwright.config.ts"], ["site", "social", "toss"]],
  ["모르는 web 파일", ["web/새-폴더/파일.ts"], ["site", "social", "toss"]],
  ["workflow", [".github/workflows/web.yml"], ["site", "social", "toss"]],
  ["약관 원문(.md여도 봄)", ["docs/legal/ko/privacy.md"], ["site"]],
  ["법적 문서 안내는 원문이 아님", ["docs/legal/README.md"], []],
  ["셀프 테스트 시험이 읽는 메모", ["docs/specs/2026-11-30-wb2-new-year-hobby-design.md"], ["social"]],
  ["design 랜딩과 셀프 테스트", ["docs/identity/design/web/legal/legal.css"], ["site"]],
  ["design 셀프 테스트", ["docs/identity/design/web/quiz/new-year-hobby/a.png"], ["social"]],
  ["ko 웹 원고는 셀프 테스트도 읽음", ["docs/identity/writing/generated/web/ko.json"], ["site", "social"]],
  ["지원 페이지 원고", ["docs/identity/writing/generated/web/support/ko.json"], ["site"]],
  ["문서와 배포 설정", ["web/CLAUDE.md", "web/docs/plans/a.md", "web/deploy/terraform/main.tf"], []],
  ["다른 단위", ["server/internal/a.go", "app-rn/src/a.ts"], []],
  ["다른 단위와 랜딩", ["server/internal/a.go", "web/site/src/a.ts"], ["site"]],
  ["토스판 코드", ["web/toss/src/main.tsx"], ["toss"]],
  ["토스판 e2e", ["web/e2e/toss.spec.ts", "web/e2e/toss-app.ts"], ["toss"]],
  ["토스판과 랜딩", ["web/toss/src/main.tsx", "web/site/src/a.ts"], ["site", "toss"]],
  ["토스판 화면 명세", ["docs/identity/design/web/toss/a.png"], ["toss"]],
  ["토스판 화면 목록", ["docs/ia/toss.json"], ["toss"]],
  ["토스판 원고와 server 견본 응답", ["docs/identity/writing/generated/toss/ko.json", "server/api/examples/new-year-report-me.json"], ["toss"]],
  ["토스판이 시험에서 읽는 계약", ["server/api/openapi.yaml"], ["toss"]],
  ["디자인 토큰", ["docs/identity/design/tokens/color.light.tokens.json"], ["site", "social", "toss"]],
  ["바뀐 것 없음", [], []],
] as const)("%s", (_name, changed, expected) => {
  expect(scopeOf(changed)).toEqual(expected);
});

test.each([
  [["site", "social", "toss"], "all"],
  [["site", "toss"], "site toss"],
  [["social"], "social"],
  [[], "none"],
] as const)("명령이 읽는 이름 %j → %s", (units, expected) => {
  expect(scopeName(units)).toBe(expected);
});
