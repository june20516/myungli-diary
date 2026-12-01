import { describe, expect, test } from "vitest";
import { hasShareMark, sharedResultPath, startPath } from "../src/config/routes.ts";
import { PROD_ORIGIN, createSocialConfig, robotsTxt } from "../src/config/site.ts";

describe("social 설정", () => {
  test("prod origin만 색인, 끝 빗금 지움", () => {
    expect(createSocialConfig({ SOCIAL_ORIGIN: `${PROD_ORIGIN}/` })).toMatchObject({ origin: PROD_ORIGIN, indexable: true });
    const staging = createSocialConfig({ SOCIAL_ORIGIN: "https://social.staging.myungli-diary.app" });
    expect(staging.indexable).toBe(false);
    expect(robotsTxt(staging)).toBe("User-agent: *\nDisallow: /\n");
    expect(createSocialConfig({}).origin).toBe("http://localhost:4322");
  });
});

describe("주소 규칙", () => {
  test("공유 표시는 결과 주소에 붙고, 친구 결과가 있으면 함께 붙음", () => {
    expect(sharedResultPath("coding")).toBe("/test/new-year-hobby/result/coding/?from=share");
    expect(sharedResultPath("coding", "knitting")).toBe("/test/new-year-hobby/result/coding/?with=knitting&from=share");
  });

  test("공유 표시는 정확한 값만 인정", () => {
    expect(hasShareMark("?from=share")).toBe(true);
    expect(hasShareMark("?with=coding&from=share")).toBe(true);
    expect(hasShareMark("")).toBe(false);
    expect(hasShareMark("?from=search")).toBe(false);
  });

  test("시작 주소는 친구 결과가 있을 때만 ?with=", () => {
    expect(startPath()).toBe("/test/new-year-hobby/");
    expect(startPath("coding")).toBe("/test/new-year-hobby/?with=coding");
  });
});
