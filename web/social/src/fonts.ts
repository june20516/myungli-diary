// social 사이트 글꼴: 사이트 전체 글자로 굵기마다 woff2 하나(페이지 50여 개, 브라우저가 그리는 저장 그림 글자도 덮음). 첫 화면에는 페이지마다
// 보이는 글자만 담은 첫 화면 글꼴을 따로 두고(layouts/Base.astro, #1576), 사이트 전체 글꼴은 나머지 글자를 맡습니다.
import { buildWebFonts, type FontRef, type WebFont } from "@myungli/site-kit";
import { SOCIAL_FACES, SOCIAL_FONT_PREFIX } from "./font-faces.ts";
import { TESTS } from "./tests/registry.ts";
import { loadNotFoundCopy } from "./copy/not-found.ts";

const PRETENDARD_400: FontRef = { family: "Pretendard", weight: 400 };
const PRETENDARD_500: FontRef = { family: "Pretendard", weight: 500 };
const PRETENDARD_600: FontRef = { family: "Pretendard", weight: 600 };
const GOWUN_DODUM: FontRef = { family: "Gowun Dodum", weight: 400 };
const GAEGU: FontRef = { family: "Gaegu", weight: 700 };

/**
 * 화면별로 첫 화면(412px, 1280px) 글자가 쓰는 면(첫 화면 글꼴을 만들어 preload, #1576, CDP CSS.getPlatformFontsForNode로 잼). 첫 화면에 없는 면은
 * 만들지 않습니다(쓰지 않는 preload는 결과 그림과 대역을 다툼).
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
  built ??= buildWebFonts(SOCIAL_FACES, socialTexts(), SOCIAL_FONT_PREFIX);
  return built;
}
