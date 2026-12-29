import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { LANGS } from "../src/config/lang.ts";
import { BUSINESS_FIELDS, SAMPLE_BUSINESS, fillPlaceholders, loadBusiness, parseBusiness } from "../src/legal/business.ts";

const SECRET = "비밀상호";
const DEPLOY_ORIGIN = "https://staging.myungli-diary.app";

type Editable = Record<string, Record<string, unknown>>;

function businessJson(edit: (business: Editable) => void = () => undefined): string {
  const fields = () => Object.fromEntries(BUSINESS_FIELDS.map((field) => [field, `${SECRET} ${field}`]));
  const business: Editable = Object.fromEntries(LANGS.map((lang) => [lang, fields()]));
  edit(business);
  return JSON.stringify(business);
}

function errorOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    return String(error);
  }
  throw new Error("오류가 나지 않음");
}

describe("parseBusiness", () => {
  test("세 언어의 다섯 값", () => {
    expect(parseBusiness(businessJson()).ja.address).toBe(`${SECRET} address`);
  });

  test.each([
    ["JSON이 아님", `{"ko": {"name": "${SECRET}"`, /JSON/],
    ["언어 빠짐", businessJson((b) => void delete b.ja), /ja 값이 없/],
    ["모르는 언어", businessJson((b) => void (b.fr = {})), /모르는 언어/],
    ["값 빠짐", businessJson((b) => void delete b.ko?.address), /ko\.address/],
    ["빈 값", businessJson((b) => void (b.en = { ...b.en, name: " " })), /en\.name/],
    ["모르는 값", businessJson((b) => void (b.en = { ...b.en, phone: SECRET })), /en에 모르는/],
    ["값 안의 빈자리 표기", businessJson((b) => void (b.ko = { ...b.ko, name: `${SECRET}{{x}}` })), /ko\.name/],
    ["D93 글자", businessJson((b) => void (b.ko = { ...b.ko, address: `${SECRET} 1·2` })), /ko\.address.*D93/],
  ])("%s은 오류이고 값을 드러내지 않음", (_name, json, message) => {
    const error = errorOf(() => parseBusiness(json));
    expect(error).toMatch(message);
    expect(error).not.toContain(SECRET);
  });
});

describe("loadBusiness", () => {
  test("파일을 주면 그 값", () => {
    const file = join(mkdtempSync(join(tmpdir(), "business-")), "business.json");
    writeFileSync(file, businessJson());
    expect(loadBusiness({ LEGAL_BUSINESS_INFO_FILE: file }, DEPLOY_ORIGIN).ko.name).toBe(`${SECRET} name`);
  });

  test.each(["http://localhost:4321", "http://127.0.0.1:47291"])("파일이 없으면 %s 빌드는 가짜 값", (origin) => {
    expect(loadBusiness({}, origin)).toBe(SAMPLE_BUSINESS);
  });

  test.each([undefined, ""])("배포 주소 빌드에서 경로가 %j이면 오류", (file) => {
    expect(() => loadBusiness({ LEGAL_BUSINESS_INFO_FILE: file }, DEPLOY_ORIGIN)).toThrow(/LEGAL_BUSINESS_INFO_FILE/);
  });
});

test("fillPlaceholders는 이스케이프해 모두 채움", () => {
  const info = { ...SAMPLE_BUSINESS.ko, name: 'A&B <"$&">' };
  expect(fillPlaceholders("<p>{{business.name}}, {{business.name}}</p>", info)).toBe("<p>A&amp;B &lt;&quot;$&amp;&quot;&gt;, A&amp;B &lt;&quot;$&amp;&quot;&gt;</p>");
});
