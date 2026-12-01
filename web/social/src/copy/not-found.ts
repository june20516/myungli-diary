// 404 문구: writing 웹 원고(랜딩과 같은 404 키, ko)를 씁니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@myungli/tokens";
import { asObject, asString, type Json } from "../data/read.ts";

export interface NotFoundCopy {
  readonly metaTitle: string;
  readonly title: string;
  readonly body: string;
  readonly home: string;
}

const KEYS = {
  metaTitle: ["web-not-found.meta.title", "notFoundMetaTitle"],
  title: ["web-not-found.page.title", "notFoundPageTitle"],
  body: ["web-not-found.page.body", "notFoundPageBody"],
  home: ["web-not-found.page.home", "notFoundPageHome"],
} as const;

export function loadNotFoundCopy(): NotFoundCopy {
  const copy = asObject(JSON.parse(readFileSync(join(REPO_ROOT, "docs/identity/writing/generated/web/ko.json"), "utf8")) as Json, "web/ko.json");
  const read = ([slot, key]: readonly [string, string]): string => asString(asObject(copy[slot], slot)[key], `${slot}.${key}`);
  return { metaTitle: read(KEYS.metaTitle), title: read(KEYS.title), body: read(KEYS.body), home: read(KEYS.home) };
}
