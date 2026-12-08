// social 사이트 글꼴: 사이트 전체 글자로 굵기마다 woff2 하나(페이지 50여 개, 브라우저가 그리는 저장 그림 글자도 덮음).
import { FONTS, buildWebFonts, type WebFace, type WebFont } from "@myungli/site-kit";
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
