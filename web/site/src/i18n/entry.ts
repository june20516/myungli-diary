import { pickLang } from "./pick.ts";

/** 언어 없는 주소가 보낼 언어 페이지. `?lang=`, 브라우저 언어, en 순으로 고르고 `#` 조각은 이어 붙입니다. */
export function languagePageUrl(location: Pick<Location, "pathname" | "search" | "hash">, browserLanguages: readonly string[]): string {
  const requested = new URLSearchParams(location.search).get("lang") ?? "";
  const path = location.pathname.endsWith("/") ? location.pathname : `${location.pathname}/`;
  return `/${pickLang([requested, ...browserLanguages])}${path}${location.hash}`;
}
