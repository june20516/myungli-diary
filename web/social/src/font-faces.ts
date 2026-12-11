// social 사이트 글꼴 면. 빌드 설정(첫 화면 글꼴 integration)도 읽으므로 다른 사이트 모듈을 가져오지 않습니다.
import { FONTS, type WebFace } from "@myungli/site-kit";

export const SOCIAL_FACES: readonly WebFace[] = [
  { family: "Pretendard", weight: 400, source: FONTS.regular },
  { family: "Pretendard", weight: 500, source: FONTS.medium },
  { family: "Pretendard", weight: 600, source: FONTS.semiBold },
  { family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum },
  // 신년 목표 손글씨(design 신년 목표 명세 "공통")
  { family: "Gaegu", weight: 700, source: FONTS.gaeguBold },
];

/** 글꼴 파일 이름 앞부분. */
export const SOCIAL_FONT_PREFIX = "social";
