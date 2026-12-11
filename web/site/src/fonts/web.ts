// 랜딩 언어별 글꼴 묶음. 글꼴을 만드는 일은 @myungli/site-kit이 합니다.
import { FONTS, buildWebFonts, ensureFonts, type WebFace, type WebFont } from "@myungli/site-kit";
import type { Lang } from "../config/lang.ts";

/** 랜딩이 쓰는 굵기: 본문 400, label-md 500, label-lg와 title 600, 문장 글꼴 400. */
const KO_EN_FACES: readonly WebFace[] = [
  { family: "Pretendard", weight: 400, source: FONTS.regular },
  { family: "Pretendard", weight: 500, source: FONTS.medium },
  { family: "Pretendard", weight: 600, source: FONTS.semiBold },
  { family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum },
];

/** ja는 토큰 `:root:lang(ja)`의 글꼴입니다. */
const JA_FACES: readonly WebFace[] = [
  { family: "Pretendard JP", weight: 400, source: FONTS.jpRegular },
  { family: "Pretendard JP", weight: 500, source: FONTS.jpMedium },
  { family: "Pretendard JP", weight: 600, source: FONTS.jpSemiBold },
  { family: "Zen Maru Gothic", weight: 400, source: FONTS.zenMaruGothic },
];

export const WEB_FACES: Readonly<Record<Lang, readonly WebFace[]>> = { ko: KO_EN_FACES, en: KO_EN_FACES, ja: JA_FACES };

/**
 * 언어 페이지 첫 화면이 쓰는 면(preload, #1576): 묶음 전부. 412px에서는 네 면이 모두 첫 화면에 보이고(CDP 측정), 1280px에서는 400과 문장 글꼴만
 * 보이지만 면마다 16~27KB라 화면 폭으로 나누지 않습니다.
 */
export const FIRST_SCREEN_FACES: Readonly<Record<Lang, readonly WebFace[]>> = WEB_FACES;

/** 언어 페이지의 글꼴 파일들. texts는 그 페이지에 보이는 모든 글입니다. */
export function buildLangFonts(lang: Lang, texts: readonly string[], loadSources: typeof ensureFonts = ensureFonts): Promise<WebFont[]> {
  return buildWebFonts(WEB_FACES[lang], texts, lang, loadSources);
}
