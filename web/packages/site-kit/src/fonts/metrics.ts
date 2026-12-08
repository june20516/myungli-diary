// 글꼴 파일의 줄 메트릭과 견본 글의 평균 글자 폭. 대체 글꼴 크기 보정(fallback.ts)이 웹 글꼴과 시스템 글꼴을 같은 방법으로 잽니다(#1576).
import { create, type Font } from "fontkitten";

/** 글자 폭을 재는 문자 체계. 페이지 언어(ko, en, ja)와 같습니다. */
export type ScriptLang = "ko" | "en" | "ja";

export const SCRIPT_LANGS: readonly ScriptLang[] = ["ko", "en", "ja"];

/**
 * 평균 글자 폭을 재는 견본 글: 랜딩 원고의 한 줄 소개와 소개 문장(공백, 문장 부호 포함, 2026-12-08).
 * 바꾸면 `pnpm --filter @myungli/site-kit measure-fallback`로 시스템 글꼴 표를 다시 만듭니다.
 */
export const SAMPLE_TEXTS: Readonly<Record<ScriptLang, string>> = {
  ko: "오늘 일진을 내 사주에 맞춰 풀어 주는 일기 내 사주로 풀이한 오늘을 보고, 그날 있었던 일을 풀이 옆에 일기로 남겨요. 잘 풀리는 날과 조심할 날은 달력에서 미리 확인해요.",
  en: "Daily Readings for Your Chart See today's reading for your chart, then keep what happened beside it in your diary. Check smooth days and careful days ahead of time in the calendar.",
  ja: "今日の干支を、あなたの命式に合わせて読み解く日記 自分の命式で読み解いた今日を見て、その日の出来事は解説の横に日記として残しましょう。うまく運ぶ日と気をつける日は、カレンダーで前もって確かめられます。",
};

/** em 단위 줄 메트릭. descent는 기준선 아래 길이(양수)입니다. */
export interface LineMetrics {
  readonly ascent: number;
  readonly descent: number;
  readonly lineGap: number;
}

export interface FaceMetrics extends LineMetrics {
  /** 견본 글의 평균 글자 폭(em). 견본 글자가 하나라도 없는 문자 체계는 비웁니다. */
  readonly advance: Partial<Record<ScriptLang, number>>;
}

/** 글꼴 파일 하나를 엽니다. 모음 파일(ttc)은 postscriptName으로 고릅니다. */
export function openFont(data: Uint8Array, postscriptName?: string): Font {
  const font = create(Buffer.from(data.buffer, data.byteOffset, data.byteLength), postscriptName);
  if (font.isCollection) throw new Error(`모음 파일이라 postscriptName이 필요함: ${font.fonts.map((face) => face.postscriptName).join(", ")}`);
  return font;
}

/**
 * 줄 메트릭은 hhea 값입니다(macOS CoreText와 capsize가 쓰는 값). 이 사이트 글꼴은 Windows가 쓰는 win 값, USE_TYPO_METRICS가 켜진 글꼴의 typo 값과
 * 1 단위 안에서 같습니다(Pretendard, Gaegu). Gowun Dodum은 typo 값이 다르지만 USE_TYPO_METRICS가 꺼져 있어 브라우저가 쓰지 않습니다.
 */
export function lineMetrics(font: Font): LineMetrics {
  return { ascent: font.hhea.ascent / font.unitsPerEm, descent: Math.abs(font.hhea.descent) / font.unitsPerEm, lineGap: font.hhea.lineGap / font.unitsPerEm };
}

/** 글의 평균 글자 폭(em). 글꼴에 없는 글자가 있으면 undefined. */
export function averageAdvance(font: Font, text: string): number | undefined {
  const codePoints = [...text].map((char) => char.codePointAt(0) ?? 0);
  if (!codePoints.every((codePoint) => font.hasGlyphForCodePoint(codePoint))) return undefined;
  const total = codePoints.reduce((sum, codePoint) => sum + font.glyphForCodePoint(codePoint).advanceWidth, 0);
  return total / codePoints.length / font.unitsPerEm;
}

export function faceMetrics(font: Font): FaceMetrics {
  const advance: Partial<Record<ScriptLang, number>> = {};
  for (const lang of SCRIPT_LANGS) {
    const value = averageAdvance(font, SAMPLE_TEXTS[lang]);
    if (value !== undefined) advance[lang] = value;
  }
  return { ...lineMetrics(font), advance };
}
