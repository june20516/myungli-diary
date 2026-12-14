// 앱 받기 한 주소 /get(D150, #1545): 기기를 보고 갈 곳을 정합니다. 브라우저 스크립트와 단위 테스트가 함께 쓰는 순수 함수입니다.
// 쿠키, 저장소, 외부 요청, 분석 없이 주소만 만듭니다.
import { localizedAppStoreUrl } from "../config/app-store.ts";
import { DEFAULT_LANG, isLang, type Lang } from "../config/lang.ts";
import type { SiteSettings } from "../config/site.ts";

/** /get이 갈 곳을 정하는 설정. 페이지에 JSON으로 실려 브라우저 스크립트가 읽습니다. */
export type GetSettings = Pick<SiteSettings, "release" | "stores" | "appStoreProviderToken">;

/** 기기 판별에 쓰는 브라우저 값(navigator.userAgent, navigator.maxTouchPoints). */
export interface DeviceHints {
  readonly userAgent: string;
  readonly maxTouchPoints: number;
}

/** /get이 보는 브라우저 값. 기기 판별 값에 브라우저 언어(navigator.language)를 더합니다. */
export interface BrowserHints extends DeviceHints {
  readonly language: string;
}

export type Device = "ios" | "android" | "other";

/** 그 밖의 기기, 출시 전, 스크립트가 꺼진 경우에 가는 랜딩(언어 고르기는 기존 루트 동작). */
export const LANDING_PATH = "/";
/**
 * 캠페인 값(c): 소문자, 숫자, 하이픈 30자 이하. 셀프 테스트는 테스트 id.
 * 30자 상한 덕에 Play referrer는 인코딩 뒤에도 Play 상한(512자)보다 훨씬 짧아 따로 자르지 않습니다(테스트가 확인).
 */
const CAMPAIGN_PATTERN = /^[a-z0-9-]{1,30}$/;

/**
 * iPhone, iPad(iPadOS 13 이상은 데스크톱 Safari처럼 Macintosh UA를 내므로 터치 점 수로 가름)는 ios, Android는 android, 나머지는 other.
 * 터치 데스크톱 Mac은 없어 Macintosh UA에 터치 점이 둘 이상이면 iPad로 봅니다.
 */
export function detectDevice({ userAgent, maxTouchPoints }: DeviceHints): Device {
  if (/\b(?:iPhone|iPad|iPod)\b/.test(userAgent)) return "ios";
  if (/\bMacintosh\b/.test(userAgent) && maxTouchPoints > 1) return "ios";
  if (/\bAndroid\b/i.test(userAgent)) return "android";
  return "other";
}

/** 주소 쿼리(location.search)의 c. 규칙에 맞지 않으면 버립니다. */
export function campaignFrom(search: string): string | undefined {
  const value = new URLSearchParams(search).get("c");
  return value !== null && CAMPAIGN_PATTERN.test(value) ? value : undefined;
}

/** 언어 태그의 첫 하위 태그가 지원 언어면 그 언어(`ko-KR` → `ko`). */
function langOf(tag: string | null): Lang | undefined {
  const primary = (tag ?? "").split("-")[0]?.toLowerCase() ?? "";
  return isLang(primary) ? primary : undefined;
}

/**
 * App Store 국가를 정할 언어(#1752). 주소 쿼리 lang(셀프 테스트가 페이지 언어를 넘김), 브라우저 언어, en 순입니다.
 * 없거나 지원하지 않는 값은 다음 차례로 넘깁니다.
 */
export function langFrom(search: string, browserLanguage: string): Lang {
  return langOf(new URLSearchParams(search).get("lang")) ?? langOf(browserLanguage) ?? DEFAULT_LANG;
}

/** App Store 주소. provider token과 캠페인이 모두 있을 때만 pt, ct, mt=8을 붙입니다(Apple은 둘 다 있어야 집계). */
export function appStoreUrl(base: string, providerToken: string, campaign: string | undefined): string {
  if (providerToken === "" || campaign === undefined) return base;
  const url = new URL(base);
  url.searchParams.set("pt", providerToken);
  url.searchParams.set("ct", campaign);
  url.searchParams.set("mt", "8");
  return url.toString();
}

/** Google Play 주소. referrer에 utm 값을 URL 인코딩해 붙이고, 캠페인이 없으면 utm_campaign을 뺍니다. */
export function playUrl(base: string, campaign: string | undefined): string {
  const utm = new URLSearchParams({ utm_source: "myungli-web", utm_medium: "web" });
  if (campaign !== undefined) utm.set("utm_campaign", campaign);
  const url = new URL(base);
  url.searchParams.set("referrer", utm.toString());
  return url.toString();
}

/** /get이 보낼 주소. 출시 전이거나 그 밖의 기기면 랜딩입니다. App Store는 언어의 국가 경로를 붙입니다(langFrom). */
export function getTarget(settings: GetSettings, hints: BrowserHints, search: string): string {
  if (settings.release !== "live") return LANDING_PATH;
  const campaign = campaignFrom(search);
  switch (detectDevice(hints)) {
    case "ios": {
      if (settings.stores.apple === "") return LANDING_PATH;
      const localized = localizedAppStoreUrl(settings.stores.apple, langFrom(search, hints.language));
      return appStoreUrl(localized, settings.appStoreProviderToken, campaign);
    }
    case "android":
      return settings.stores.google === "" ? LANDING_PATH : playUrl(settings.stores.google, campaign);
    case "other":
      return LANDING_PATH;
  }
}

/** 페이지에 실을 설정. 출시 전에는 스토어 주소와 token을 비워 HTML에 남기지 않습니다(#1543). */
export function pageSettings(settings: GetSettings): GetSettings {
  if (settings.release === "live") return { release: "live", stores: settings.stores, appStoreProviderToken: settings.appStoreProviderToken };
  return { release: "soon", stores: { apple: "", google: "" }, appStoreProviderToken: "" };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 페이지에 실린 JSON을 읽습니다. 모양이 틀리면 undefined(스크립트는 랜딩으로 보냄). */
export function parseGetSettings(json: string): GetSettings | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return undefined;
  }
  if (!isRecord(parsed) || !isRecord(parsed.stores)) return undefined;
  const { release, appStoreProviderToken } = parsed;
  const { apple, google } = parsed.stores;
  if ((release !== "soon" && release !== "live") || typeof appStoreProviderToken !== "string" || typeof apple !== "string" || typeof google !== "string") return undefined;
  return { release, stores: { apple, google }, appStoreProviderToken };
}

/** <script type="application/json"> 안에 넣을 JSON. "<"를 풀어 써 태그가 끊기지 않게 합니다. */
export function settingsJson(settings: GetSettings): string {
  return JSON.stringify(pageSettings(settings)).replaceAll("<", "\\u003c");
}
