// 법적 문서의 사업자 정보(D126 ②, D162 ④). 원문에는 빈자리 표기만 있고 빌드가 값을 채웁니다.
// 값은 공개 저장소와 CI 로그에 남기지 않으므로 오류 글에는 언어와 값 이름만 적습니다.
import { readFileSync } from "node:fs";
import { findD93 } from "@myungli/site-kit";
import { LANGS, isLang, type Lang } from "../config/lang.ts";
import { escapeHtml } from "./html.ts";

export const BUSINESS_FIELDS = ["name", "representative", "address", "registrationNumber", "mailOrderNumber"] as const;
type BusinessField = (typeof BUSINESS_FIELDS)[number];
export type BusinessInfo = Readonly<Record<BusinessField, string>>;
export type Business = Readonly<Record<Lang, BusinessInfo>>;

const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;
const FIELD_PREFIX = "business.";

const SAMPLE_INFO: BusinessInfo = {
  name: "(사업자명)",
  representative: "(대표자)",
  address: "(사업장 주소)",
  registrationNumber: "(사업자등록번호)",
  mailOrderNumber: "(통신판매업 신고번호)",
};
/** PR과 로컬 빌드가 쓰는 가짜 값. */
export const SAMPLE_BUSINESS: Business = { ko: SAMPLE_INFO, en: SAMPLE_INFO, ja: SAMPLE_INFO };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    // JSON.parse의 오류 글에는 원문 일부가 들어가므로 이어 붙이지 않습니다.
    throw new Error("사업자 정보가 JSON이 아닙니다");
  }
}

function parseInfo(lang: Lang, value: unknown): BusinessInfo {
  if (!isObject(value)) throw new Error(`사업자 정보에 ${lang} 값이 없습니다`);
  if (Object.keys(value).some((key) => !BUSINESS_FIELDS.some((field) => field === key))) throw new Error(`사업자 정보 ${lang}에 모르는 값이 있습니다`);
  const read = (field: BusinessField): string => {
    const text = value[field];
    if (typeof text !== "string" || text.trim() === "") throw new Error(`사업자 정보 ${lang}.${field} 값이 비었습니다`);
    if (text.includes("{{") || text.includes("}}")) throw new Error(`사업자 정보 ${lang}.${field} 값에 빈자리 표기가 들어 있습니다`);
    // 여기서 막지 않으면 빌드 뒤 D93 검사가 걸린 글(값)을 로그에 냅니다.
    if (findD93(text).length > 0) throw new Error(`사업자 정보 ${lang}.${field} 값에 쓰지 않는 글자(D93)가 있습니다`);
    return text;
  };
  return {
    name: read("name"),
    representative: read("representative"),
    address: read("address"),
    registrationNumber: read("registrationNumber"),
    mailOrderNumber: read("mailOrderNumber"),
  };
}

/** Secret LEGAL_BUSINESS_INFO의 JSON(언어 → 다섯 값)을 읽습니다. */
export function parseBusiness(json: string): Business {
  const parsed = parseJson(json);
  if (!isObject(parsed)) throw new Error("사업자 정보는 언어마다 값을 둔 JSON이어야 합니다");
  if (!Object.keys(parsed).every(isLang)) throw new Error(`사업자 정보에 모르는 언어가 있습니다(쓰는 언어는 ${LANGS.join(", ")})`);
  return { ko: parseInfo("ko", parsed.ko), en: parseInfo("en", parsed.en), ja: parseInfo("ja", parsed.ja) };
}

function isLocalOrigin(origin: string): boolean {
  return ["localhost", "127.0.0.1"].includes(new URL(origin).hostname);
}

/** 배포 빌드는 LEGAL_BUSINESS_INFO_FILE(파일 경로)이 꼭 있어야 하고, 로컬 주소로 만드는 PR과 로컬 빌드는 가짜 값을 씁니다. */
export function loadBusiness(env: { readonly LEGAL_BUSINESS_INFO_FILE?: string | undefined }, origin: string): Business {
  const file = env.LEGAL_BUSINESS_INFO_FILE ?? "";
  if (file !== "") return parseBusiness(readFileSync(file, "utf8"));
  if (isLocalOrigin(origin)) return SAMPLE_BUSINESS;
  throw new Error(`배포 빌드(${origin})에는 사업자 정보 파일 경로 LEGAL_BUSINESS_INFO_FILE이 필요합니다`);
}

function fieldOf(name: string): BusinessField | undefined {
  return BUSINESS_FIELDS.find((field) => name === `${FIELD_PREFIX}${field}`);
}

/** 중괄호 두 겹 표기가 모두 아는 빈자리인지 봅니다. */
export function checkPlaceholders(text: string): void {
  const unknown = [...text.matchAll(PLACEHOLDER)].filter((match) => fieldOf(match[1] ?? "") === undefined).map((match) => match[0]);
  if (unknown.length > 0) throw new Error(`모르는 빈자리 표기 ${unknown.join(", ")}`);
  if (/\{\{|\}\}/.test(text.replaceAll(PLACEHOLDER, ""))) throw new Error("빈자리 표기 밖에 {{ 나 }}가 있습니다");
}

/** HTML의 빈자리를 이스케이프한 값으로 채웁니다. */
export function fillPlaceholders(html: string, info: BusinessInfo): string {
  return html.replaceAll(PLACEHOLDER, (placeholder, name: string) => {
    const field = fieldOf(name);
    if (field === undefined) throw new Error(`모르는 빈자리 표기 ${placeholder}`);
    return escapeHtml(info[field]);
  });
}
