import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang } from "../config/lang.ts";
import type { LegalDocumentName } from "../config/legal.ts";
import { LEGAL_SOURCE_DIR } from "../config/paths.ts";
import { siteConfig } from "../config/site.ts";
import { fillPlaceholders, loadBusiness } from "./business.ts";
import { convertLegal, type ConvertedDocument } from "./convert.ts";

const business = loadBusiness(process.env, siteConfig.origin);

/** 원문을 바꾸고 사업자 정보를 채운 문서. 원문이 없으면 빌드가 멈춥니다. */
export function loadLegalDocument(lang: Lang, name: LegalDocumentName): ConvertedDocument {
  const { title, html } = convertLegal(readFileSync(join(LEGAL_SOURCE_DIR, lang, `${name}.md`), "utf8"));
  return { title, html: fillPlaceholders(html, business[lang]) };
}
