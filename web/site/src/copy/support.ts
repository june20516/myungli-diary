// 지원 페이지 글과, 법적 문서와 함께 쓰는 머리 띠, 아래쪽 글자(writing 생성물, #1872).
import { join } from "node:path";
import { findD93 } from "@myungli/site-kit";
import type { Lang } from "../config/lang.ts";
import { WRITING_SUPPORT_DIR } from "../config/paths.ts";
import { isObject, readJsonObject } from "./load.ts";

const SUPPORT_SLOT = "system.support";
const EMAIL_PARAM = "{email}";

export interface SupportCopy {
  readonly brand: string;
  readonly terms: string;
  readonly privacy: string;
  /** 아래쪽 지원 페이지 링크. */
  readonly support: string;
  readonly title: string;
  readonly contactHead: string;
  readonly contactBody: string;
  /** 문의 메일 안내에서 메일 주소의 앞과 뒤 글. */
  readonly emailBody: { readonly before: string; readonly after: string };
  readonly deleteHead: string;
  readonly deleteBody: string;
  readonly deleteLink: string;
  readonly legalHead: string;
}

function splitEmail(text: string, file: string): SupportCopy["emailBody"] {
  const [before, after, ...rest] = text.split(EMAIL_PARAM);
  if (before === undefined || after === undefined || rest.length > 0) throw new Error(`support.email.body에 ${EMAIL_PARAM}이 하나 있어야 합니다: ${file}`);
  return { before, after };
}

export function loadSupportCopy(lang: Lang, dir: string = WRITING_SUPPORT_DIR): SupportCopy {
  const file = join(dir, `${lang}.json`);
  const texts = readJsonObject(file)[SUPPORT_SLOT];
  const text = (key: string): string => {
    const value = isObject(texts) ? texts[key] : undefined;
    if (typeof value !== "string" || value.trim() === "") throw new Error(`지원 페이지 원고에 ${key}가 없음: ${file}`);
    if (findD93(value).length > 0) throw new Error(`지원 페이지 원고 ${key}에 쓰지 않는 글자(D93)가 있음: ${file}`);
    return value;
  };
  return {
    brand: text("support.brand"),
    terms: text("support.legal.terms"),
    privacy: text("support.legal.privacy"),
    support: text("support.nav.support"),
    title: text("support.title"),
    contactHead: text("support.contact.head"),
    contactBody: text("support.contact.body"),
    emailBody: splitEmail(text("support.email.body"), file),
    deleteHead: text("support.delete.head"),
    deleteBody: text("support.delete.body"),
    deleteLink: text("support.delete.link"),
    legalHead: text("support.legal.head"),
  };
}
