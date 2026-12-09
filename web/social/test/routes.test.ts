import { describe, expect, test } from "vitest";
import { hasShareMark, siteRoot, SITE_ROOT_GLOBAL, testRoutes } from "../src/config/routes.ts";

describe("주소 규칙", () => {
  test("테스트 id가 주소에 들어감", () => {
    const routes = testRoutes("new-year-resolution");
    expect(routes.testPath).toBe("/test/new-year-resolution/");
    expect(routes.resultPath("body-proof")).toBe("/test/new-year-resolution/result/body-proof/");
    expect(routes.ogPath("body-proof")).toBe("/test/new-year-resolution/result/body-proof/og.png");
    expect(testRoutes("new-year-hobby").testPath).toBe("/test/new-year-hobby/");
  });

  test("공유 표시는 결과 주소에 붙고, 친구 결과가 있으면 함께 붙음", () => {
    const { sharedResultPath } = testRoutes("new-year-resolution");
    expect(sharedResultPath("body-proof")).toBe("/test/new-year-resolution/result/body-proof/?from=share");
    expect(sharedResultPath("coding", "knitting")).toBe("/test/new-year-resolution/result/coding/?with=knitting&from=share");
  });

  test("공유 표시는 정확한 값만 인정", () => {
    expect(hasShareMark("?from=share")).toBe(true);
    expect(hasShareMark("?with=coding&from=share")).toBe(true);
    expect(hasShareMark("")).toBe(false);
    expect(hasShareMark("?from=search")).toBe(false);
  });

  test("시작 주소는 친구 결과가 있을 때만 ?with=", () => {
    const { startPath } = testRoutes("new-year-hobby");
    expect(startPath()).toBe("/test/new-year-hobby/");
    expect(startPath("coding")).toBe("/test/new-year-hobby/?with=coding");
  });
});

describe("사이트 뿌리(#1622 artifact)", () => {
  test("전역 값이 없거나 모양이 다르면 /", () => {
    expect(siteRoot({})).toBe("/");
    expect(siteRoot({ [SITE_ROOT_GLOBAL]: "_f/v1/" })).toBe("/");
    expect(siteRoot({ [SITE_ROOT_GLOBAL]: "/_f/v1" })).toBe("/");
    expect(siteRoot({ [SITE_ROOT_GLOBAL]: 3 })).toBe("/");
  });

  test("artifact 뿌리 아래로 주소를 만듦", () => {
    const root = siteRoot({ [SITE_ROOT_GLOBAL]: "/_f/1796794392-0f85/" });
    const routes = testRoutes("new-year-hobby-v2", root);
    expect(routes.testPath).toBe("/_f/1796794392-0f85/test/new-year-hobby-v2/");
    expect(routes.sharedResultPath("hiking")).toBe("/_f/1796794392-0f85/test/new-year-hobby-v2/result/hiking/?from=share");
  });
});
