import { describe, expect, test } from "vitest";
import { APP_STORE_COUNTRY, localizedAppStoreUrl } from "../src/config/app-store.ts";
import { LANGS } from "../src/config/lang.ts";
import { SITE_SETTINGS } from "../src/config/site.ts";

const BASE = "https://apps.apple.com/app/id6829967838";

describe("App Store 국가 경로(#1752)", () => {
  test("지원 언어마다 국가가 있음", () => {
    expect(Object.keys(APP_STORE_COUNTRY).sort()).toEqual([...LANGS].sort());
  });

  test.each([
    ["ko", "https://apps.apple.com/kr/app/id6829967838"],
    ["ja", "https://apps.apple.com/jp/app/id6829967838"],
    ["en", "https://apps.apple.com/us/app/id6829967838"],
  ] as const)("%s → %s", (lang, expected) => {
    expect(localizedAppStoreUrl(BASE, lang)).toBe(expected);
  });

  test("쿼리는 그대로 둠", () => {
    expect(localizedAppStoreUrl(`${BASE}?pt=1&ct=a&mt=8`, "ja")).toBe("https://apps.apple.com/jp/app/id6829967838?pt=1&ct=a&mt=8");
  });

  test("빈 주소(출시 전)는 빈 주소", () => {
    expect(localizedAppStoreUrl("", "ko")).toBe("");
  });

  test("지금 설정의 주소는 국가 경로가 없는 원본(쓰는 자리에서 붙임)", () => {
    expect(new URL(SITE_SETTINGS.stores.apple).pathname).toMatch(/^\/app\//);
  });
});
