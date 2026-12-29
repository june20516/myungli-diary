// 토스에 올릴 묶음의 검사(spec 6절). 문제 목록을 돌려주고, 없으면 빈 배열입니다.
import { readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { findD93 } from "@myungli/site-kit";
import { COPY_MARK } from "../copy/mark.ts";
import { FAKE_MARK } from "../fake-mark.ts";

const TEXT_FILES = new Set([".html", ".js", ".css", ".json"]);
const OUR_SITE = /https?:\/\/[a-z.-]*myungli-diary\.app[^"'`\s)]*/g;
/** server와, 법률 안내에 필요한 문서만 허용합니다. */
const ALLOWED = /^https:\/\/(?:api[a-z-]*\.myungli-diary\.app(?:\/|$)|(?:staging\.)?myungli-diary\.app\/legal\/)/;

/** 진짜 앱 이름으로 만든 묶음에만 하는 검사. */
function releaseProblems(name: string, text: string): string[] {
  return text.includes(COPY_MARK) ? [`임시 문구가 들어 있음: ${name}`] : [];
}

function fileProblems(name: string, text: string): string[] {
  const problems: string[] = [];
  if (text.includes(FAKE_MARK)) problems.push(`가짜 연결부가 들어 있음: ${name}`);
  if (text.includes("apps.apple.com")) problems.push(`App Store 주소가 있음: ${name}`);
  if (text.includes("play.google.com")) problems.push(`Google Play 주소가 있음: ${name}`);
  for (const [url] of text.matchAll(OUR_SITE)) if (!ALLOWED.test(url)) problems.push(`우리 웹 주소가 있음: ${name} (${url})`);
  if (extname(name) !== ".html") return problems;
  if (/<iframe/i.test(text)) problems.push(`iframe이 있음: ${name}`);
  if (findD93(text).length > 0) problems.push(`D93 글자가 있음: ${name}`);
  return problems;
}

export function checkDist(dir: string, { release }: { readonly release: boolean }): string[] {
  const names = readdirSync(dir, { recursive: true, encoding: "utf8" });
  const missing = names.includes("index.html") ? [] : ["index.html이 없음"];
  return [...missing, ...names.filter((name) => TEXT_FILES.has(extname(name))).flatMap((name) => {
    const text = readFileSync(join(dir, name), "utf8");
    return [...fileProblems(name, text), ...(release ? releaseProblems(name, text) : [])];
  })];
}
