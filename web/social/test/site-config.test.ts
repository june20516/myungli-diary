import { describe, expect, test } from "vitest";
import { PROD_ORIGIN, appLink, createSocialConfig, robotsTxt } from "../src/config/site.ts";

describe("social 설정", () => {
  test("prod origin만 색인, 끝 빗금 지움", () => {
    expect(createSocialConfig({ SOCIAL_ORIGIN: `${PROD_ORIGIN}/` })).toMatchObject({ origin: PROD_ORIGIN, indexable: true });
    const staging = createSocialConfig({ SOCIAL_ORIGIN: "https://social.staging.myungli-diary.app" });
    expect(staging.indexable).toBe(false);
    expect(robotsTxt(staging)).toBe("User-agent: *\nDisallow: /\n");
    expect(createSocialConfig({}).origin).toBe("http://localhost:4322");
  });

  test("앱 버튼은 테스트 id를 캠페인 값으로 붙인 /get(D150)", () => {
    expect(createSocialConfig({}).appLink("new-year-hobby")).toBe("https://myungli-diary.app/get?c=new-year-hobby");
    expect(appLink("new-year-resolution")).toBe("https://myungli-diary.app/get?c=new-year-resolution");
  });

  test.each(["New-Year", "new_year", "", "a".repeat(31)])("/get이 버릴 테스트 id(%s)는 빌드에서 막음", (testId) => {
    expect(() => appLink(testId)).toThrow(/캠페인 값 규칙/);
  });
});
