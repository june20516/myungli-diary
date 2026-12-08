import { describe, expect, test } from "vitest";
import { SITE_SETTINGS } from "../src/config/site.ts";
import {
  LANDING_PATH,
  appStoreUrl,
  campaignFrom,
  detectDevice,
  getTarget,
  pageSettings,
  parseGetSettings,
  playUrl,
  settingsJson,
  type DeviceHints,
  type GetSettings,
} from "../src/get/target.ts";

const APPLE = "https://apps.apple.com/app/id6829967838";
const GOOGLE = "https://play.google.com/store/apps/details?id=app.myungli.diary";
const LIVE: GetSettings = { release: "live", stores: { apple: APPLE, google: GOOGLE }, appStoreProviderToken: "126895641" };
const SOON: GetSettings = { ...LIVE, release: "soon" };

const IPHONE: DeviceHints = {
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  maxTouchPoints: 5,
};
const IPAD_OLD: DeviceHints = {
  userAgent: "Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1",
  maxTouchPoints: 5,
};
/** iPadOS 13 이상 Safari는 데스크톱 Mac과 같은 UA를 냅니다. */
const IPADOS_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const IPADOS: DeviceHints = { userAgent: IPADOS_UA, maxTouchPoints: 5 };
const MAC: DeviceHints = { userAgent: IPADOS_UA, maxTouchPoints: 0 };
const ANDROID: DeviceHints = {
  userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  maxTouchPoints: 5,
};
const ANDROID_TABLET: DeviceHints = {
  userAgent: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  maxTouchPoints: 10,
};
/** Google 문서의 크롤러 UA(Chrome 판 자리는 실제 값으로 바뀜). */
const GOOGLEBOT_SMARTPHONE: DeviceHints = {
  userAgent:
    "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  maxTouchPoints: 0,
};
const GOOGLEBOT_DESKTOP: DeviceHints = { userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", maxTouchPoints: 0 };
const WINDOWS: DeviceHints = {
  userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  maxTouchPoints: 10,
};

describe("detectDevice", () => {
  test.each([
    ["iPhone", IPHONE, "ios"],
    ["iPad(옛 UA)", IPAD_OLD, "ios"],
    ["iPadOS(데스크톱 UA와 터치 점)", IPADOS, "ios"],
    ["Mac(터치 점 없음)", MAC, "other"],
    ["Android 폰", ANDROID, "android"],
    ["Android 태블릿", ANDROID_TABLET, "android"],
    ["Windows 터치 노트북", WINDOWS, "other"],
    ["스마트폰 Googlebot(Android UA)", GOOGLEBOT_SMARTPHONE, "android"],
    ["데스크톱 Googlebot", GOOGLEBOT_DESKTOP, "other"],
  ] as const)("%s → %s", (_name, hints, device) => {
    expect(detectDevice(hints)).toBe(device);
  });
});

describe("campaignFrom", () => {
  test.each([
    ["?c=new-year-hobby", "new-year-hobby"],
    ["?c=a", "a"],
    [`?c=${"a".repeat(30)}`, "a".repeat(30)],
    [`?c=${"a".repeat(31)}`, undefined],
    ["?c=New-Year", undefined],
    ["?c=new_year", undefined],
    ["?c=new%20year", undefined],
    ["?c=%ED%95%9C", undefined],
    ["?c=", undefined],
    ["?x=new-year-hobby", undefined],
    ["", undefined],
  ] as const)("%s → %s", (search, expected) => {
    expect(campaignFrom(search)).toBe(expected);
  });
});

describe("appStoreUrl", () => {
  test("token과 캠페인이 모두 있으면 pt, ct, mt=8", () => {
    expect(appStoreUrl(APPLE, "126895641", "new-year-hobby")).toBe(`${APPLE}?pt=126895641&ct=new-year-hobby&mt=8`);
  });

  test("token이 없으면 그대로", () => {
    expect(appStoreUrl(APPLE, "", "new-year-hobby")).toBe(APPLE);
  });

  test("캠페인이 없으면 그대로", () => {
    expect(appStoreUrl(APPLE, "126895641", undefined)).toBe(APPLE);
  });
});

describe("playUrl", () => {
  test("캠페인이 있으면 referrer에 utm 셋을 URL 인코딩", () => {
    expect(playUrl(GOOGLE, "new-year-hobby")).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb%26utm_campaign%3Dnew-year-hobby`);
  });

  test("캠페인이 없으면 utm_campaign 없이", () => {
    expect(playUrl(GOOGLE, undefined)).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb`);
  });

  test("가장 긴 c(30자)도 referrer는 디코딩하면 utm 쿼리이고 Play 상한 512자 이하", () => {
    const referrer = new URL(playUrl(GOOGLE, "a".repeat(30))).searchParams.get("referrer") ?? "";
    expect(new URLSearchParams(referrer).get("utm_campaign")).toBe("a".repeat(30));
    expect(encodeURIComponent(referrer).length).toBeLessThanOrEqual(512);
  });
});

describe("getTarget", () => {
  test("iPhone은 App Store 캠페인 링크", () => {
    expect(getTarget(LIVE, IPHONE, "?c=new-year-hobby")).toBe(`${APPLE}?pt=126895641&ct=new-year-hobby&mt=8`);
  });

  test("iPadOS(데스크톱 UA)도 App Store", () => {
    expect(getTarget(LIVE, IPADOS, "?c=new-year-hobby")).toBe(`${APPLE}?pt=126895641&ct=new-year-hobby&mt=8`);
  });

  test("Android는 Google Play referrer", () => {
    expect(getTarget(LIVE, ANDROID, "?c=new-year-hobby")).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb%26utm_campaign%3Dnew-year-hobby`);
  });

  test.each([
    ["Mac", MAC],
    ["Windows", WINDOWS],
  ] as const)("데스크톱(%s)은 랜딩", (_name, hints) => {
    expect(getTarget(LIVE, hints, "?c=new-year-hobby")).toBe(LANDING_PATH);
  });

  test("잘못된 c는 버리고 스토어 기본 주소(App Store), utm_campaign 없음(Play)", () => {
    expect(getTarget(LIVE, IPHONE, "?c=New%20Year")).toBe(APPLE);
    expect(getTarget(LIVE, ANDROID, "?c=New%20Year")).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb`);
  });

  test("봇: 스마트폰 Googlebot은 Android라 Play, 데스크톱 Googlebot은 랜딩(noindex 페이지라 색인과 무관)", () => {
    expect(getTarget(LIVE, GOOGLEBOT_SMARTPHONE, "?c=new-year-hobby")).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb%26utm_campaign%3Dnew-year-hobby`);
    expect(getTarget(LIVE, GOOGLEBOT_DESKTOP, "?c=new-year-hobby")).toBe(LANDING_PATH);
  });

  test("너무 긴 c도 버림", () => {
    expect(getTarget(LIVE, IPHONE, `?c=${"a".repeat(31)}`)).toBe(APPLE);
  });

  test("c가 없으면 App Store는 기본 주소, Play는 utm_campaign 없이", () => {
    expect(getTarget(LIVE, IPHONE, "")).toBe(APPLE);
    expect(getTarget(LIVE, ANDROID, "")).toBe(`${GOOGLE}&referrer=utm_source%3Dmyungli-web%26utm_medium%3Dweb`);
  });

  test("provider token이 없으면 App Store에 캠페인을 붙이지 않음", () => {
    expect(getTarget({ ...LIVE, appStoreProviderToken: "" }, IPADOS, "?c=new-year-hobby")).toBe(APPLE);
  });

  test.each([
    ["iPhone", IPHONE],
    ["iPadOS", IPADOS],
    ["Android", ANDROID],
    ["Windows", WINDOWS],
  ] as const)("release: soon이면 %s도 랜딩", (_name, hints) => {
    expect(getTarget(SOON, hints, "?c=new-year-hobby")).toBe(LANDING_PATH);
  });

  test("지금 설정(출시 뒤)은 iPhone을 App Store, Android를 Google Play로", () => {
    expect(getTarget(SITE_SETTINGS, IPHONE, "?c=new-year-hobby")).toBe(getTarget(LIVE, IPHONE, "?c=new-year-hobby"));
    expect(getTarget(SITE_SETTINGS, IPHONE, "?c=new-year-hobby")).toMatch(/^https:\/\/apps\.apple\.com\//);
    expect(getTarget(SITE_SETTINGS, ANDROID, "?c=new-year-hobby")).toMatch(/^https:\/\/play\.google\.com\//);
  });
});

describe("페이지에 싣는 설정", () => {
  test("출시 전에는 스토어 주소와 token을 비움", () => {
    expect(pageSettings(SOON)).toEqual({ release: "soon", stores: { apple: "", google: "" }, appStoreProviderToken: "" });
    expect(settingsJson({ ...SITE_SETTINGS, release: "soon" })).not.toContain("apps.apple.com");
  });

  test("출시 뒤에는 그대로 싣고 되읽으면 같음", () => {
    expect(parseGetSettings(settingsJson(LIVE))).toEqual(LIVE);
  });

  test("< 는 풀어 써 script 태그가 끊기지 않음", () => {
    const json = settingsJson({ ...LIVE, appStoreProviderToken: "</script>" });
    expect(json).not.toContain("<");
    expect(parseGetSettings(json)?.appStoreProviderToken).toBe("</script>");
  });

  test.each(["", "{", "null", "[]", '{"release":"later","stores":{"apple":"","google":""},"appStoreProviderToken":""}', '{"release":"live","stores":{"apple":1,"google":""},"appStoreProviderToken":""}', '{"release":"live","appStoreProviderToken":""}'])(
    "모양이 틀린 JSON은 undefined: %s",
    (json) => {
      expect(parseGetSettings(json)).toBeUndefined();
    },
  );
});
