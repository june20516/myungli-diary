import { describe, expect, test } from "vitest";
import { SITE_SETTINGS, createSiteConfig, robotsTxt } from "../src/config/site.ts";

describe("createSiteConfig", () => {
  test("WEB_ORIGIN이 없으면 로컬 주소", () => {
    expect(createSiteConfig({}).origin).toBe("http://localhost:4321");
  });

  test("WEB_ORIGIN 끝의 빗금은 뗌", () => {
    expect(createSiteConfig({ WEB_ORIGIN: "https://staging.myungli-diary.app/" }).origin).toBe("https://staging.myungli-diary.app");
  });

  test("법적 문서와 지원은 server 주소에 언어", () => {
    expect(createSiteConfig({}).legal("ja")).toEqual({
      terms: "https://api.myungli-diary.app/legal/terms?lang=ja",
      privacy: "https://api.myungli-diary.app/legal/privacy?lang=ja",
      support: "https://api.myungli-diary.app/support?lang=ja",
    });
  });

  test("app-ads.txt 줄", () => {
    expect(createSiteConfig({}).appAdsTxt).toBe("google.com, pub-5703509220233743, DIRECT, f08c47fec0942fa0");
  });

  test("출시 뒤인데 스토어 주소가 비면 오류", () => {
    expect(() => createSiteConfig({}, { ...SITE_SETTINGS, release: "live", stores: { apple: "", google: "" } })).toThrow(/스토어 주소/);
  });

  test("두 스토어 공개가 끝나 기본값은 출시 뒤(#1571)", () => {
    expect(createSiteConfig({}).release).toBe("live");
  });

  test("두 스토어 주소는 미리 들어 있어 출시 때 release만 바꾸면 됨(#1543)", () => {
    expect(createSiteConfig({}).stores).toEqual({
      apple: "https://apps.apple.com/app/id6829967838",
      google: "https://play.google.com/store/apps/details?id=app.myungli.diary",
    });
    expect(createSiteConfig({}, { ...SITE_SETTINGS, release: "live" }).release).toBe("live");
  });

  test("App Store provider token(E28, 공개 값)", () => {
    expect(createSiteConfig({}).appStoreProviderToken).toBe("126895641");
  });
});

describe("검색 색인", () => {
  test("prod origin만 색인을 허용", () => {
    expect(createSiteConfig({ WEB_ORIGIN: "https://myungli-diary.app" }).indexable).toBe(true);
    expect(createSiteConfig({ WEB_ORIGIN: "https://staging.myungli-diary.app" }).indexable).toBe(false);
    expect(createSiteConfig({}).indexable).toBe(false);
  });

  test("robots.txt는 색인 여부를 따름", () => {
    expect(robotsTxt(createSiteConfig({ WEB_ORIGIN: "https://myungli-diary.app" }))).toBe("User-agent: *\nAllow: /\n");
    expect(robotsTxt(createSiteConfig({ WEB_ORIGIN: "https://staging.myungli-diary.app" }))).toBe("User-agent: *\nDisallow: /\n");
  });
});
