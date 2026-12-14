// App Store 주소의 국가 경로(#1752). Apple 웹은 국가 없는 주소를 Accept-Language와 상관없이 /us/로 보내므로
// 페이지 언어의 국가를 붙여 그 언어 등록정보를 엽니다. 다른 나라 계정 기기는 Apple이 자기 스토어로 다시 보냅니다(Campaign links 도움말).
// 랜딩 배지와 /get 브라우저 스크립트가 함께 쓰므로 Node 전용 모듈을 들이지 않습니다.
import type { Lang } from "./lang.ts";

/** 언어 → App Store 국가 코드. 언어와 국가 대응은 이 표 한곳입니다. */
export const APP_STORE_COUNTRY: Readonly<Record<Lang, string>> = {
  ko: "kr",
  ja: "jp",
  en: "us",
};

/** 국가 없는 App Store 주소(`https://apps.apple.com/app/id…`)에 언어의 국가 경로를 붙입니다. 빈 주소(출시 전)는 그대로입니다. */
export function localizedAppStoreUrl(base: string, lang: Lang): string {
  if (base === "") return base;
  const url = new URL(base);
  url.pathname = `/${APP_STORE_COUNTRY[lang]}${url.pathname}`;
  return url.toString();
}
