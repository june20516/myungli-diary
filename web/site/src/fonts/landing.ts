// 랜딩 언어 페이지와 그 언어 404가 쓰는 글꼴. 페이지(@font-face)와 글꼴 파일 엔드포인트가 같은 결과를 씁니다.
import { LANGS, type Lang } from "../config/lang.ts";
import { loadCopy } from "../copy/load.ts";
import { LANG_NATIVE_NAME } from "../i18n/locale.ts";
import type { WebFont } from "@myungli/site-kit";
import { buildLangFonts } from "./web.ts";

/** 원고 밖에서 페이지에 보이는 글: 언어 이름. */
const FIXED_TEXTS: readonly string[] = Object.values(LANG_NATIVE_NAME);

/** 그 언어 페이지(랜딩, 404)에 보일 수 있는 모든 글. */
export function landingTexts(lang: Lang): string[] {
  return [...loadCopy(lang).allTexts(), ...FIXED_TEXTS];
}

const built = new Map<Lang, Promise<WebFont[]>>();

export function landingFonts(lang: Lang): Promise<WebFont[]> {
  let fonts = built.get(lang);
  if (fonts === undefined) {
    fonts = buildLangFonts(lang, landingTexts(lang));
    built.set(lang, fonts);
  }
  return fonts;
}

export async function allLandingFonts(): Promise<WebFont[]> {
  return (await Promise.all(LANGS.map((lang) => landingFonts(lang)))).flat();
}
