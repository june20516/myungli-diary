import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DESIGN_LOGO_DIR } from "@myungli/site-kit";
import { describe, expect, test } from "vitest";
import { LANGS } from "../src/config/lang.ts";
import { LEGAL_DOCUMENTS, legalPagePath } from "../src/config/legal.ts";
import { WRITING_SUPPORT_DIR } from "../src/config/paths.ts";
import { loadSupportCopy } from "../src/copy/support.ts";
import { languagePageUrl } from "../src/i18n/entry.ts";
import { SAMPLE_BUSINESS } from "../src/legal/business.ts";
import { loadLegalDocument } from "../src/legal/documents.ts";
import { inlineWordmark } from "../src/legal/wordmark.ts";

test("언어 페이지 주소", () => {
  expect(legalPagePath("ja", "terms")).toBe("/ja/legal/terms/");
  expect(legalPagePath("ko", "support")).toBe("/ko/support/");
});

describe("languagePageUrl", () => {
  const at = (pathname: string, search = "", hash = "") => ({ pathname, search, hash });

  test.each([
    ["lang 쿼리가 브라우저 언어보다 먼저", at("/legal/terms/", "?lang=ja"), ["ko-KR"], "/ja/legal/terms/"],
    ["쿼리의 지역 표기", at("/support/", "?lang=ko-KR"), ["en"], "/ko/support/"],
    ["쿼리가 없으면 브라우저 언어", at("/legal/privacy/"), ["fr-FR", "ja-JP"], "/ja/legal/privacy/"],
    ["모르는 쿼리는 브라우저 언어", at("/legal/privacy/", "?lang=fr"), ["ko-KR"], "/ko/legal/privacy/"],
    ["빈 쿼리도 브라우저 언어", at("/support/", "?lang="), ["ja"], "/ja/support/"],
    ["모두 모르면 en", at("/legal/terms/", "?lang=fr"), ["de"], "/en/legal/terms/"],
    ["# 조각을 이어 붙임", at("/legal/privacy/", "?lang=ko", "#web-visitors"), [], "/ko/legal/privacy/#web-visitors"],
    ["끝 빗금이 없는 주소", at("/legal/terms", "?lang=ko"), [], "/ko/legal/terms/"],
  ])("%s", (_name, location, languages, expected) => {
    expect(languagePageUrl(location, languages)).toBe(expected);
  });
});

describe("원문", () => {
  test.each(LANGS.flatMap((lang) => LEGAL_DOCUMENTS.map((name) => [lang, name] as const)))("%s %s: 사업자 정보가 채워지고 빈자리가 없음", (lang, name) => {
    const { title, html } = loadLegalDocument(lang, name);
    expect(title).not.toBe("");
    expect(html).not.toMatch(/\{\{|\}\}/);
    for (const value of Object.values(SAMPLE_BUSINESS[lang])) expect(html).toContain(value);
  });
});

describe("지원 페이지 원고", () => {
  test.each(LANGS)("%s: 메일 주소 자리를 앞뒤로 나눔", (lang) => {
    const { emailBody } = loadSupportCopy(lang);
    expect(`${emailBody.before}${emailBody.after}`).not.toContain("{email}");
  });

  test("키가 빠지거나 메일 자리가 없으면 오류", () => {
    const source = readFileSync(join(WRITING_SUPPORT_DIR, "ko.json"), "utf8");
    const dirWith = (json: string) => {
      const dir = mkdtempSync(join(tmpdir(), "support-"));
      writeFileSync(join(dir, "ko.json"), json);
      return dir;
    };
    expect(() => loadSupportCopy("ko", dirWith(source.replace("support.nav.support", "support.nav")))).toThrow(/support\.nav\.support/);
    expect(() => loadSupportCopy("ko", dirWith(source.replace("{email}", "메일")))).toThrow(/\{email\}/);
  });
});

describe("inlineWordmark", () => {
  const svg = readFileSync(join(DESIGN_LOGO_DIR, "wordmark.svg"), "utf8");

  test("크기를 지우고 글자 색과 이름을 붙임", () => {
    const inline = inlineWordmark(svg, "명리일기");
    expect(inline).toMatch(/^<svg role="img" aria-label="명리일기" /);
    expect(/<svg [^>]*>/.exec(inline)?.[0]).not.toMatch(/\s(?:width|height)=/);
    expect(inline).toContain('fill="currentColor"');
  });

  test("원본 모양이 바뀌면 오류", () => {
    expect(() => inlineWordmark(svg.replace(' height="64"', ""), "명리일기")).toThrow(/width와 height/);
    expect(() => inlineWordmark(svg.replace("#2b2b2a", "#000000"), "명리일기")).toThrow(/fill/);
  });
});
