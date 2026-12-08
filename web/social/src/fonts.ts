// social 사이트 글꼴: 사이트 전체 글자로 굵기마다 woff2 하나(페이지 50여 개, 브라우저가 그리는 저장 그림 글자도 덮음).
import { FONTS, buildWebFonts, type FontRef, type WebFace, type WebFont } from "@myungli/site-kit";
import { TESTS } from "./tests/registry.ts";
import { loadNotFoundCopy } from "./copy/not-found.ts";

const FACES: readonly WebFace[] = [
  { family: "Pretendard", weight: 400, source: FONTS.regular },
  { family: "Pretendard", weight: 500, source: FONTS.medium },
  { family: "Pretendard", weight: 600, source: FONTS.semiBold },
  { family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum },
  // 신년 목표 손글씨(design 신년 목표 명세 "공통")
  { family: "Gaegu", weight: 700, source: FONTS.gaeguBold },
];

const PRETENDARD_400: FontRef = { family: "Pretendard", weight: 400 };
const PRETENDARD_500: FontRef = { family: "Pretendard", weight: 500 };
const PRETENDARD_600: FontRef = { family: "Pretendard", weight: 600 };
const GOWUN_DODUM: FontRef = { family: "Gowun Dodum", weight: 400 };
const GAEGU: FontRef = { family: "Gaegu", weight: 700 };

/**
 * 화면별로 첫 화면(412px, 1280px) 글자가 쓰는 면(preload, #1576, CDP CSS.getPlatformFontsForNode로 잼). 첫 화면에 없는 면은 preload하지 않습니다
 * (social 글꼴은 사이트 전체 글자라 면마다 80~220KB여서, 쓰지 않는 면이 결과 그림과 대역을 다툼).
 */
export const FIRST_SCREEN_FONTS = {
  /** 신년 취미 시작. */
  hobbyStart: [GOWUN_DODUM, PRETENDARD_500, PRETENDARD_600],
  /** 신년 취미 결과. */
  hobbyResult: [GOWUN_DODUM, PRETENDARD_400, PRETENDARD_500, PRETENDARD_600],
  /** 신년 목표 시작과 결과. */
  resolution: [GAEGU, GOWUN_DODUM],
} as const satisfies Record<string, readonly FontRef[]>;

/** 브라우저가 채우는 숫자, 날짜, 퍼센트 등: 출력 가능한 ASCII 전부. */
const ASCII = Array.from({ length: 0x7f - 0x20 }, (_, index) => String.fromCharCode(0x20 + index)).join("");
/** 오행 도장 이름. */
const ELEMENT_NAMES = "목화토금수";

export function socialTexts(): string[] {
  return [ASCII, ELEMENT_NAMES, ...TESTS.flatMap((test) => test.texts()), ...Object.values(loadNotFoundCopy())];
}

let built: Promise<WebFont[]> | undefined;

export function socialFonts(): Promise<WebFont[]> {
  built ??= buildWebFonts(FACES, socialTexts(), "social");
  return built;
}
