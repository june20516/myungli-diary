import { describe, expect, test } from "vitest";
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
