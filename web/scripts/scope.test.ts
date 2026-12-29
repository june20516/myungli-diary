import { expect, test } from "vitest";
import { scopeOf } from "./scope.ts";

test.each([
  ["랜딩 코드", ["web/site/src/config/site.ts", "web/e2e/legal.spec.ts"], "site"],
  ["셀프 테스트 코드", ["web/social/src/config/site.ts", "web/e2e/quiz-v2.ts", "web/packages/saju/src/chart.ts"], "social"],
  ["두 사이트", ["web/site/src/config/site.ts", "web/social/src/config/site.ts"], "all"],
  ["공용 패키지", ["web/packages/site-kit/src/d93.ts"], "all"],
  ["Hosting 설정", ["web/firebase.json"], "all"],
  ["lockfile", ["web/pnpm-lock.yaml"], "all"],
  ["두 사이트가 쓰는 e2e 도구", ["web/e2e/fonts.ts"], "all"],
  ["모르는 web 파일", ["web/새-폴더/파일.ts"], "all"],
  ["workflow", [".github/workflows/web.yml"], "all"],
  ["약관 원문(.md여도 봄)", ["docs/legal/ko/privacy.md"], "site"],
  ["법적 문서 안내는 원문이 아님", ["docs/legal/README.md"], "none"],
  ["셀프 테스트 시험이 읽는 메모", ["docs/specs/2026-11-30-wb2-new-year-hobby-design.md"], "social"],
  ["design 랜딩과 셀프 테스트", ["docs/identity/design/web/legal/legal.css"], "site"],
  ["design 셀프 테스트", ["docs/identity/design/web/quiz/new-year-hobby/a.png"], "social"],
  ["ko 웹 원고는 셀프 테스트도 읽음", ["docs/identity/writing/generated/web/ko.json"], "all"],
  ["지원 페이지 원고", ["docs/identity/writing/generated/web/support/ko.json"], "site"],
  ["문서와 배포 설정", ["web/CLAUDE.md", "web/docs/plans/a.md", "web/deploy/terraform/main.tf"], "none"],
  ["다른 단위", ["server/api/openapi.yaml", "app-rn/src/a.ts"], "none"],
  ["다른 단위와 랜딩", ["server/api/openapi.yaml", "web/site/src/a.ts"], "site"],
  ["바뀐 것 없음", [], "none"],
] as const)("%s", (_name, changed, expected) => {
  expect(scopeOf(changed)).toBe(expected);
});
