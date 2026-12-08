// 대체 글꼴 크기 보정(#1576): 웹 글꼴이 오기 전 시스템 글꼴을 웹 글꼴의 글자 폭과 줄 메트릭에 맞춰, 글꼴이 바뀌어도 줄과 위치가 움직이지 않게 합니다.
// 웹 글꼴 쪽 값은 빌드 때 원본 파일에서(subset.ts), 시스템 글꼴 쪽 값은 scripts/measure-fallback-fonts.ts가 잰 표(fallback-system.ts)에서 옵니다.
import { readTokenFiles, flatten, toCssVariables, type TokenFiles } from "@myungli/tokens";
import type { FaceMetrics, ScriptLang } from "./metrics.ts";
import { SYSTEM_FACES } from "./fallback-system.ts";

export type SystemFontId = "apple-sd-gothic-neo" | "noto-sans-cjk-kr" | "hiragino-sans" | "noto-sans-cjk-jp" | "arial";

/** 시스템 글꼴의 굵기 하나. 값은 측정 스크립트가 파일에서 읽습니다. */
export interface SystemFace {
  readonly system: SystemFontId;
  readonly weight: number;
  /** local()에 쓰는 이름: 전체 이름과 PostScript 이름(브라우저마다 맞추는 이름이 다름). */
  readonly localNames: readonly string[];
  /** 견본 글 평균 글자 폭(em). */
  readonly advance: Partial<Record<ScriptLang, number>>;
}

interface FallbackSystem {
  readonly id: SystemFontId;
  /** 대체 글꼴 이름 꼬리: `<웹 글꼴> Fallback <label>`. */
  readonly label: string;
}

/**
 * 언어마다 브라우저가 기본 sans-serif로 그리는 시스템 글꼴. 위에서부터 그 기기에 있는 첫 글꼴이 쓰입니다(없는 local()은 건너뜀).
 * ko: macOS, iOS는 Apple SD Gothic Neo, Android와 Linux는 Noto Sans CJK KR. ja: macOS, iOS는 Hiragino Sans, Android와 Linux는 Noto Sans CJK JP.
 * en: Arial(macOS, iOS, Windows에 같은 파일). Windows의 맑은 고딕, Yu Gothic, Android의 Roboto는 이 저장소에서 파일을 잴 수 없어 넣지 않았고,
 * 그 기기는 지금처럼 보정 없는 기본 글꼴로 먼저 그립니다.
 */
export const FALLBACK_SYSTEMS: Readonly<Record<ScriptLang, readonly FallbackSystem[]>> = {
  ko: [
    { id: "apple-sd-gothic-neo", label: "Apple" },
    { id: "noto-sans-cjk-kr", label: "Noto" },
  ],
  en: [{ id: "arial", label: "Arial" }],
  ja: [
    { id: "hiragino-sans", label: "Apple" },
    { id: "noto-sans-cjk-jp", label: "Noto" },
  ],
};

/** 보정에 필요한 웹 글꼴 정보(WebFont의 일부). */
export interface MeasuredFace {
  readonly family: string;
  readonly weight: number;
  readonly metrics: FaceMetrics;
}

export interface FallbackFace {
  readonly family: string;
  readonly weight: number;
  readonly localNames: readonly string[];
  /** 백분율. */
  readonly sizeAdjust: number;
  readonly ascentOverride: number;
  readonly descentOverride: number;
  readonly lineGapOverride: number;
}

export function fallbackFamily(family: string, label: string): string {
  return `${family} Fallback ${label}`;
}

/** 굵기가 같은 면, 없으면 가장 가까운 면(같은 거리면 굵은 쪽). */
function nearestFace(faces: readonly SystemFace[], weight: number): SystemFace | undefined {
  return [...faces].sort((a, b) => Math.abs(a.weight - weight) - Math.abs(b.weight - weight) || b.weight - a.weight)[0];
}

/**
 * 웹 글꼴 하나에 맞춘 시스템 글꼴 면들. size-adjust는 견본 글 평균 폭의 비, 줄 메트릭 재정의는 웹 글꼴 값을 size-adjust로 나눈 값입니다
 * (재정의 값에도 size-adjust가 곱해지므로, CSS Fonts 5 size-adjust).
 */
export function fallbackFaces(fonts: readonly MeasuredFace[], lang: ScriptLang, systemFaces: readonly SystemFace[] = SYSTEM_FACES): FallbackFace[] {
  return fonts.flatMap((font) => {
    const webAdvance = font.metrics.advance[lang];
    if (webAdvance === undefined) throw new Error(`웹 글꼴에 ${lang} 견본 글자가 없음: ${font.family} ${font.weight}`);
    return FALLBACK_SYSTEMS[lang].map(({ id, label }) => {
      const face = nearestFace(
        systemFaces.filter((candidate) => candidate.system === id),
        font.weight,
      );
      const systemAdvance = face?.advance[lang];
      if (face === undefined || systemAdvance === undefined) throw new Error(`시스템 글꼴 표에 ${id}의 ${lang} 폭이 없음`);
      const scale = webAdvance / systemAdvance;
      return {
        family: fallbackFamily(font.family, label),
        weight: font.weight,
        localNames: face.localNames,
        sizeAdjust: scale * 100,
        ascentOverride: (font.metrics.ascent / scale) * 100,
        descentOverride: (font.metrics.descent / scale) * 100,
        lineGapOverride: (font.metrics.lineGap / scale) * 100,
      };
    });
  });
}

function percent(value: number): string {
  return `${Number(value.toFixed(2))}%`;
}

export function fallbackFaceCss(face: FallbackFace): string {
  const src = face.localNames.map((name) => `local("${name}")`).join(",");
  return (
    `@font-face{font-family:"${face.family}";font-style:normal;font-weight:${face.weight};src:${src};` +
    `size-adjust:${percent(face.sizeAdjust)};ascent-override:${percent(face.ascentOverride)};descent-override:${percent(face.descentOverride)};line-gap-override:${percent(face.lineGapOverride)}}`
  );
}

/** 웹 글꼴 이름 → 그 뒤에 둘 대체 글꼴 이름들. */
export function fallbackFamilies(fonts: readonly MeasuredFace[], lang: ScriptLang): Map<string, string[]> {
  const families = new Map<string, string[]>();
  for (const font of fonts) families.set(font.family, FALLBACK_SYSTEMS[lang].map(({ label }) => fallbackFamily(font.family, label)));
  return families;
}

function quote(family: string): string {
  return `"${family}"`;
}

function unquote(family: string): string {
  return family.trim().replace(/^["']|["']$/g, "");
}

/** 글꼴 목록에서 웹 글꼴 바로 뒤에 그 대체 글꼴을 끼웁니다. 웹 글꼴이 오는 동안 브라우저는 다음 글꼴(대체 글꼴)로 그립니다. */
export function withFallbacks(stack: string, families: ReadonlyMap<string, readonly string[]>): string {
  return stack
    .split(",")
    .flatMap((entry) => [entry.trim(), ...(families.get(unquote(entry)) ?? []).map(quote)])
    .join(", ");
}

/** 웹 글꼴 이름을 CSS 변수 이름 꼬리로: "Gowun Dodum" → gowun-dodum. */
export function familySlug(family: string): string {
  return family.toLowerCase().replace(/\s+/g, "-");
}

/** 토큰의 글꼴 목록 변수(--font-family-*). 참조(var())는 빼고 글꼴 이름이 적힌 것만. */
function tokenFontStacks(files: TokenFiles, lang: ScriptLang): Map<string, string> {
  const variables = toCssVariables(flatten(lang === "ja" ? files.ja : files.ko));
  return new Map([...variables].filter(([name, value]) => name.startsWith("--font-family-") && !value.startsWith("var(")));
}

/**
 * 대체 글꼴을 끼운 글꼴 목록 변수.
 * 토큰 변수(--font-family-*)는 tokens.css보다 구체적인 선택자로 덮습니다(Astro가 스타일 파일 link를 이 style 뒤에 두므로 순서로는 이기지 못함).
 * 토큰 밖에서 글꼴을 고르는 CSS(social 신년 목표 등)는 `--font-stack-<글꼴>`(웹 글꼴과 대체 글꼴, 일반 글꼴 이름 없음)을 씁니다.
 */
export function fontStackCss(fonts: readonly MeasuredFace[], lang: ScriptLang, files: TokenFiles = readTokenFiles().files): string {
  const families = fallbackFamilies(fonts, lang);
  const declarations = [
    ...[...tokenFontStacks(files, lang)].map(([name, value]) => `${name}:${withFallbacks(value, families)}`),
    ...[...families].map(([family, fallbacks]) => `--font-stack-${familySlug(family)}:${[family, ...fallbacks].map(quote).join(", ")}`),
  ];
  const selector = lang === "ja" ? "html:root:lang(ja)" : "html:root";
  return `${selector}{${declarations.join(";")}}`;
}
