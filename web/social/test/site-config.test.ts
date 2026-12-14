import { describe, expect, test } from "vitest";
import { PROD_ORIGIN, SOCIAL_LANG, appLink, createSocialConfig, robotsTxt } from "../src/config/site.ts";

describe("social 설정", () => {
  test("prod origin만 색인, 끝 빗금 지움", () => {
    expect(createSocialConfig({ SOCIAL_ORIGIN: `${PROD_ORIGIN}/` })).toMatchObject({ origin: PROD_ORIGIN, indexable: true });
    const staging = createSocialConfig({ SOCIAL_ORIGIN: "https://social.staging.myungli-diary.app" });
    expect(staging.indexable).toBe(false);
    expect(robotsTxt(staging)).toBe("User-agent: *\nDisallow: /\n");
    expect(createSocialConfig({}).origin).toBe("http://localhost:4322");
  });

  test("앱 버튼은 테스트 id를 캠페인 값으로, 페이지 언어를 lang으로 붙인 /get(D150, #1752)", () => {
    expect(createSocialConfig({}).appLink("new-year-hobby", "ko")).toBe("https://myungli-diary.app/get?c=new-year-hobby&lang=ko");
    expect(appLink("new-year-resolution", "ja")).toBe("https://myungli-diary.app/get?c=new-year-resolution&lang=ja");
    expect(appLink("new-year-resolution", "en")).toBe("https://myungli-diary.app/get?c=new-year-resolution&lang=en");
  });

  test("social 페이지 언어는 ko", () => {
    expect(SOCIAL_LANG).toBe("ko");
  });

  test.each(["New-Year", "new_year", "", "a".repeat(31)])("/get이 버릴 테스트 id(%s)는 빌드에서 막음", (testId) => {
    expect(() => appLink(testId, SOCIAL_LANG)).toThrow(/캠페인 값 규칙/);
  });
});
