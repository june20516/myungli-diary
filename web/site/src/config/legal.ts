// 이용약관, 개인정보 처리방침, 지원 페이지의 주소(D162 ①). 언어 페이지와, 언어를 골라 보내는 언어 없는 주소가 있습니다.
import type { Lang } from "./lang.ts";

export const LEGAL_DOCUMENTS = ["terms", "privacy"] as const;
export type LegalDocumentName = (typeof LEGAL_DOCUMENTS)[number];

/** 아래쪽 링크 순서(V145). */
export const LEGAL_PAGES = [...LEGAL_DOCUMENTS, "support"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

/** 언어 없는 주소. 앱이 `?lang=`을 붙여 열고 스토어에도 등록합니다. */
export const LEGAL_ENTRY_PATH: Readonly<Record<LegalPage, string>> = {
  terms: "/legal/terms/",
  privacy: "/legal/privacy/",
  support: "/support/",
};

export function legalPagePath(lang: Lang, page: LegalPage): string {
  return `/${lang}${LEGAL_ENTRY_PATH[page]}`;
}

/** 지원 페이지가 안내하는 문의 메일(E14). */
export const SUPPORT_MAIL = "support@myungli-diary.app";
