// 문장 검토 도구(AQ2-WB3): writing 생성물을 원고 키와 문장으로 펴고, 화면에 보이는 글이 어느 원고 키인지 찾습니다.
// 브라우저에서도 쓰므로 Node API를 쓰지 않습니다.
import { josaForms } from "../text/josa.ts";

export interface CopyEntry {
  /** 원고 키. 예: `ui.startTitle`, `results[hiking].name`, `questions[3].options[1]`, `pairs[a|b].line`. */
  readonly key: string;
  readonly value: string;
}

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

/** 화면 글이 아니라 항목을 가리키는 칸(결과 id, 대상, 짝 표시 등). */
const IDENTITY_FIELDS = new Set(["id", "target", "way", "category", "a", "b", "case", "main", "side", "with", "mates", "stem"]);

/** 배열 항목의 이름: id가 있으면 id, 짝이면 `a|b`, 엮기면 `main|side`, 그 밖은 번호. */
function itemName(item: Json, index: number): string {
  if (item === null || typeof item !== "object" || Array.isArray(item)) return String(index);
  const object = item as { readonly [key: string]: Json };
  if (typeof object.id === "string") return object.id;
  if (typeof object.a === "string" && typeof object.b === "string") return `${object.a}|${object.b}`;
  if (typeof object.main === "string" && typeof object.side === "string") return `${object.main}|${object.side}`;
  return String(index);
}

/** 생성물 JSON을 원고 키와 문장 목록으로 폅니다. 빈 문장과 항목 표시 칸은 뺍니다. */
export function flattenCopy(json: Json, prefix = ""): CopyEntry[] {
  if (typeof json === "string") return json.trim() === "" ? [] : [{ key: prefix, value: json }];
  if (json === null || typeof json !== "object") return [];
  if (Array.isArray(json)) return (json as readonly Json[]).flatMap((item, index) => flattenCopy(item, `${prefix}[${itemName(item, index)}]`));
  return Object.entries(json as { readonly [key: string]: Json }).flatMap(([key, value]) =>
    IDENTITY_FIELDS.has(key) ? [] : flattenCopy(value, prefix === "" ? key : `${prefix}.${key}`),
  );
}

/** 견줄 때는 빈칸과 빗금(원고의 줄 나눔 표시)을 뺍니다. 화면은 빗금 자리에서 줄을 바꾸거나 빈칸으로 잇습니다. */
export const compactText = (text: string): string => text.replace(/[\s/]/g, "");

const PLACEHOLDER = /\{(\w+)(?::([^}]+))?\}/g;
const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** `{name}`, `{name:조사}` 틀을 채워진 문장과 견줄 정규식으로 바꿉니다. 자리표시자가 없으면 null. */
export function templatePattern(template: string): RegExp | null {
  if (!template.match(PLACEHOLDER)) return null;
  let pattern = "";
  let last = 0;
  for (const match of template.matchAll(PLACEHOLDER)) {
    pattern += escapeRegExp(compactText(template.slice(last, match.index)));
    const josa = match[2];
    pattern += josa === undefined ? ".+?" : `.+?(?:${josaForms(josa).map(escapeRegExp).join("|")})`;
    last = match.index + match[0].length;
  }
  pattern += escapeRegExp(compactText(template.slice(last)));
  return new RegExp(`^${pattern}$`, "u");
}

export interface CopyMatcher {
  /** 화면 글과 같은 원고 키들(같은 문장이 여러 키에 있으면 모두). 없으면 빈 배열. */
  match(text: string): readonly string[];
  readonly entries: readonly CopyEntry[];
}

/** 자리표시자 없는 문장은 그대로 찾아보고, 틀 문장만 정규식으로 견줍니다. */
export function createCopyMatcher(entries: readonly CopyEntry[]): CopyMatcher {
  const exact = new Map<string, string[]>();
  const templates: { readonly key: string; readonly pattern: RegExp }[] = [];
  for (const entry of entries) {
    const pattern = templatePattern(entry.value);
    if (pattern) {
      templates.push({ key: entry.key, pattern });
      continue;
    }
    const compact = compactText(entry.value);
    if (compact === "") continue;
    exact.set(compact, [...(exact.get(compact) ?? []), entry.key]);
  }
  return {
    entries,
    match(text) {
      const compact = compactText(text);
      if (compact === "") return [];
      const found = exact.get(compact);
      if (found) return found;
      return templates.filter((template) => template.pattern.test(compact)).map((template) => template.key);
    },
  };
}
