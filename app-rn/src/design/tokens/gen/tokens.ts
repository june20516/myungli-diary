// 생성 코드: npm run gen:tokens. 손으로 고치지 않습니다.
import type { FontFamilyList, GradientToken, TypeStyle } from '../token-types';
/** 의미 역할 색. */
export interface ColorTokens {
  /** 오행 견본: 색 자체를 보여주는 자리. 모드와 관계없이 같은 값이고 항상 swatch.border를 둡니다 */
  readonly ohaengWoodSwatch: string;
  /** 오행 견본: 색 자체를 보여주는 자리. 모드와 관계없이 같은 값이고 항상 swatch.border를 둡니다 */
  readonly ohaengFireSwatch: string;
  /** 오행 견본: 색 자체를 보여주는 자리. 모드와 관계없이 같은 값이고 항상 swatch.border를 둡니다 */
  readonly ohaengEarthSwatch: string;
  /** 오행 견본: 색 자체를 보여주는 자리. 모드와 관계없이 같은 값이고 항상 swatch.border를 둡니다 */
  readonly ohaengMetalSwatch: string;
  /** 오행 견본: 색 자체를 보여주는 자리. 모드와 관계없이 같은 값이고 항상 swatch.border를 둡니다 */
  readonly ohaengWaterSwatch: string;
  /** 기본 바탕 */
  readonly bgBase: string;
  /** 시트·패널 바탕 */
  readonly bgSheet: string;
  /** 본문 글자 */
  readonly textPrimary: string;
  /** 보조 글자 */
  readonly textSecondary: string;
  /** 선 */
  readonly line: string;
  /** 주 버튼 바탕 */
  readonly actionPrimary: string;
  /** 주 버튼 글자 */
  readonly actionOnPrimary: string;
  /** 용어 토큰 바탕 (굵게 하지 않음) */
  readonly termBg: string;
  /** 용어 토큰 글자 */
  readonly termFg: string;
  /** 권유 글자: 고르지 않은 자리에서 해 보라고 권하는 옅은 초록 글자와 아이콘(일기 쓰기 질문 뗀 자리, V102). 글자 대비 4.5 이상인 가장 옅은 sage */
  readonly inviteFg: string;
  /** 좋은 날(YONGSIN_DAY) 배지 바탕 */
  readonly badgeGoodBg: string;
  /** 좋은 날 배지 글자 */
  readonly badgeGoodFg: string;
  /** 귀인의 날(GWIIN_DAY) 배지 바탕 */
  readonly badgeGwiinBg: string;
  /** 귀인의 날 배지 글자 */
  readonly badgeGwiinFg: string;
  /** 기신의 날(GISIN_DAY) 배지 바탕 */
  readonly badgeGisinBg: string;
  /** 기신의 날 배지 글자 */
  readonly badgeGisinFg: string;
  /** 평범한 날(ORDINARY_DAY) 배지 테두리. 바탕은 없음 */
  readonly badgeOrdinaryBorder: string;
  /** 평범한 날 배지 글자 */
  readonly badgeOrdinaryFg: string;
  /** 캘린더 LuckLevel GOOD 날짜 칸 채우기. NEUTRAL은 채우지 않음 */
  readonly calendarGoodBg: string;
  /** 캘린더 LuckLevel CAUTION 날짜 칸 채우기 */
  readonly calendarCautionBg: string;
  /** 캘린더 아주 잘 풀리는 날 칸 채우기. good과 명도는 같고 채도가 더 높음(1.4.0) */
  readonly calendarLevelGreat: string;
  /** 캘린더 잘 풀리는 날 칸 채우기(1.4.0). calendar.good.bg는 그대로 둠 */
  readonly calendarLevelGood: string;
  /** 캘린더 조심할 날 칸 채우기. 회색이고 명도를 낮춰 good과 구분(1.4.0) */
  readonly calendarLevelCaution: string;
  /** 달력 요일 머리 '일'. 날짜 숫자에는 쓰지 않음 */
  readonly calendarWeekdaySun: string;
  /** 달력 요일 머리 '토'. 날짜 숫자에는 쓰지 않음 */
  readonly calendarWeekdaySat: string;
  /** 흰 표면(bg.sheet) 위 옅은 채움: 확인 창 취소 버튼 등. chip.bg는 흰 표면 위에서 보이지 않음(1.4.0) */
  readonly fillSoft: string;
  /** 현재 강조 바탕(지금 대운, 올해 세운 칸, 띠 표 일주 열). 옅은 회색이라 sage 꼬리표와 용어 칩이 묻히지 않음. 카드(bg.sheet) 위에서만(1.4.0, V93) */
  readonly highlightBg: string;
  /** 토스트 바탕 (반전색) */
  readonly inverseBg: string;
  /** 토스트 글자 (반전색) */
  readonly inverseFg: string;
  /** 비활성 버튼 바탕 */
  readonly disabledBg: string;
  /** 비활성 글자. 대비 3:1 이상 (WCAG 1.4.3 비활성 예외) */
  readonly disabledFg: string;
  /** 진한 낙관 도장 위에 새기는 날짜 숫자 */
  readonly sealKnock: string;
  /** 옅은 낙관 도장 위의 sage 글자 (선택된 날 숫자, 질문 카드 버튼 글자). action.primary 대신 */
  readonly sealOnSoft: string;
  /** 진한 낙관 도장 (선택된 탭, 반응, 일기 종이, 달력 오늘 윤곽선) */
  readonly sealFill: string;
  /** 옅은 낙관 도장 (달력 일기 쓴 날, 일기 목록, 질문 카드 버튼 뒤) */
  readonly sealSoft: string;
  /** 좋은 날의 성격 한자 태그 바탕 (배지 귀인과 같은 톤, hanja-tag와 요소 tone) */
  readonly tagGoodBg: string;
  /** 좋은 날의 성격 한자 태그 글자 */
  readonly tagGoodFg: string;
  /** 나쁜 날의 성격 한자 태그 바탕 */
  readonly tagBadBg: string;
  /** 나쁜 날의 성격 한자 태그 글자 */
  readonly tagBadFg: string;
  /** 중립 길흉 톤 테두리. 바탕은 없음 */
  readonly tagNeutralBorder: string;
  /** 중립 길흉 톤 글자 */
  readonly tagNeutralFg: string;
  /** 같은 날 일기 사이 점선 (흐름 줄보다 한 단계 뚜렷함) */
  readonly timelineEntry: string;
  /** 일기 목록 세로 흐름 줄 */
  readonly timelineLine: string;
  /** 집중 시간 낮 칩 앞 채운 해 아이콘(D122, V115, 1.8.0). 칩 바탕 위 비텍스트 대비 3:1 이상 */
  readonly timeDay: string;
  /** 집중 시간 밤 칩 앞 채운 달 아이콘(D122, V115, 1.8.0). 칩 바탕 위 비텍스트 대비 3:1 이상 */
  readonly timeNight: string;
  /** 칩 바탕 (반투명 흰색) */
  readonly chipBg: string;
  /** 오행 견본 테두리 */
  readonly swatchBorder: string;
  /** 상태 꼬리표 바탕 (진행 중·다음·지금·올해) */
  readonly statusBg: string;
  /** 상태 꼬리표 글자 */
  readonly statusFg: string;
  /** 시트·확인 창 바깥 덮개 */
  readonly scrim: string;
  /** 반투명 탭 바 바탕. 투명도 줄이기가 켜지면 bg.sheet */
  readonly barBg: string;
  /** skeleton 자리 */
  readonly skeletonBone: string;
  /** 원국표 칸처럼 글자가 얹히는 오행 바탕 */
  readonly ohaengWoodBg: string;
  /** 오행 글자 */
  readonly ohaengWoodFg: string;
  /** hanja-tag ganji 흰 원(bg.sheet) 안 한자색. 오행 글자가 bg.sheet에서 읽히면 글자색, 아니면 알약 바탕색(V78과 같은 규칙, 1.5.0) */
  readonly ohaengWoodGlyph: string;
  /** 원국표 칸처럼 글자가 얹히는 오행 바탕 */
  readonly ohaengFireBg: string;
  /** 오행 글자 */
  readonly ohaengFireFg: string;
  /** hanja-tag ganji 흰 원(bg.sheet) 안 한자색. 오행 글자가 bg.sheet에서 읽히면 글자색, 아니면 알약 바탕색(V78과 같은 규칙, 1.5.0) */
  readonly ohaengFireGlyph: string;
  /** 원국표 칸처럼 글자가 얹히는 오행 바탕 */
  readonly ohaengEarthBg: string;
  /** 오행 글자 */
  readonly ohaengEarthFg: string;
  /** hanja-tag ganji 흰 원(bg.sheet) 안 한자색. 오행 글자가 bg.sheet에서 읽히면 글자색, 아니면 알약 바탕색(V78과 같은 규칙, 1.5.0) */
  readonly ohaengEarthGlyph: string;
  /** 원국표 칸처럼 글자가 얹히는 오행 바탕 */
  readonly ohaengMetalBg: string;
  /** 오행 글자 */
  readonly ohaengMetalFg: string;
  /** 금, 수 칸의 1px 안쪽 테두리(ohaeng.cell, stem.chip, hanja-tag ganji 알약). 칸이 화면 바탕과 가까운 모드에서만 보이고, 그 밖에는 칸 바탕과 같은 값(1.5.0) */
  readonly ohaengMetalBorder: string;
  /** hanja-tag ganji 흰 원(bg.sheet) 안 한자색. 오행 글자가 bg.sheet에서 읽히면 글자색, 아니면 알약 바탕색(V78과 같은 규칙, 1.5.0) */
  readonly ohaengMetalGlyph: string;
  /** 원국표 칸처럼 글자가 얹히는 오행 바탕 */
  readonly ohaengWaterBg: string;
  /** 오행 글자 */
  readonly ohaengWaterFg: string;
  /** 금, 수 칸의 1px 안쪽 테두리(ohaeng.cell, stem.chip, hanja-tag ganji 알약). 칸이 화면 바탕과 가까운 모드에서만 보이고, 그 밖에는 칸 바탕과 같은 값(1.5.0) */
  readonly ohaengWaterBorder: string;
  /** hanja-tag ganji 흰 원(bg.sheet) 안 한자색. 오행 글자가 bg.sheet에서 읽히면 글자색, 아니면 알약 바탕색(V78과 같은 규칙, 1.5.0) */
  readonly ohaengWaterGlyph: string;
}
export const lightColors: ColorTokens = {
  ohaengWoodSwatch: '#418e47',
  ohaengFireSwatch: '#d24d45',
  ohaengEarthSwatch: '#dea645',
  ohaengMetalSwatch: '#f8fafd',
  ohaengWaterSwatch: '#18202b',
  bgBase: '#f7f7f6',
  bgSheet: '#ffffff',
  textPrimary: '#2b2b2a',
  textSecondary: '#5b5b57',
  line: '#dededc',
  actionPrimary: '#47634c',
  actionOnPrimary: '#ffffff',
  termBg: '#e8f2e9',
  termFg: '#47634c',
  inviteFg: '#597f61',
  badgeGoodBg: '#976b26',
  badgeGoodFg: '#ffffff',
  badgeGwiinBg: '#f8eddd',
  badgeGwiinFg: '#745423',
  badgeGisinBg: '#eeeeed',
  badgeGisinFg: '#5b5b57',
  badgeOrdinaryBorder: '#c7c7c5',
  badgeOrdinaryFg: '#5b5b57',
  calendarGoodBg: '#f8eddd',
  calendarCautionBg: '#eeeeed',
  calendarLevelGreat: '#ffe6c5',
  calendarLevelGood: '#fff0dc',
  calendarLevelCaution: '#d4d4d3',
  calendarWeekdaySun: '#733a35',
  calendarWeekdaySat: '#65470f',
  fillSoft: '#eeeeed',
  highlightBg: '#f7f7f6',
  inverseBg: '#2b2b2a',
  inverseFg: '#eeeeed',
  disabledBg: '#eeeeed',
  disabledFg: '#747570',
  sealKnock: '#f2f9f3',
  sealOnSoft: '#354838',
  sealFill: '#47634c',
  sealSoft: 'rgba(71, 99, 76, 0.22)',
  tagGoodBg: '#f8eddd',
  tagGoodFg: '#745423',
  tagBadBg: '#eeeeed',
  tagBadFg: '#5b5b57',
  tagNeutralBorder: '#c7c7c5',
  tagNeutralFg: '#5b5b57',
  timelineEntry: '#c7c7c5',
  timelineLine: '#dededc',
  timeDay: '#b8811a',
  timeNight: '#355a8f',
  chipBg: 'rgba(255, 255, 255, 0.7)',
  swatchBorder: 'rgba(43, 43, 42, 0.18)',
  statusBg: '#e8f2e9',
  statusFg: '#47634c',
  scrim: 'rgba(27, 27, 26, 0.32)',
  barBg: 'rgba(255, 255, 255, 0.62)',
  skeletonBone: 'rgba(43, 43, 42, 0.07)',
  ohaengWoodBg: '#dff1df',
  ohaengWoodFg: '#2f5831',
  ohaengWoodGlyph: '#2f5831',
  ohaengFireBg: '#ffe4e0',
  ohaengFireFg: '#733a35',
  ohaengFireGlyph: '#733a35',
  ohaengEarthBg: '#f7e9d5',
  ohaengEarthFg: '#65470f',
  ohaengEarthGlyph: '#65470f',
  ohaengMetalBg: '#f5f7f9',
  ohaengMetalFg: '#474e55',
  ohaengMetalBorder: '#b9bec4',
  ohaengMetalGlyph: '#474e55',
  ohaengWaterBg: '#242e3d',
  ohaengWaterFg: '#eef2f9',
  ohaengWaterBorder: '#242e3d',
  ohaengWaterGlyph: '#242e3d',
};
export const darkColors: ColorTokens = {
  ohaengWoodSwatch: '#418e47',
  ohaengFireSwatch: '#d24d45',
  ohaengEarthSwatch: '#dea645',
  ohaengMetalSwatch: '#f8fafd',
  ohaengWaterSwatch: '#18202b',
  bgBase: '#1b1b1a',
  bgSheet: '#2b2b2a',
  textPrimary: '#eeeeed',
  textSecondary: '#ababa7',
  line: '#424340',
  actionPrimary: '#b8cebc',
  actionOnPrimary: '#1b1b1a',
  termBg: '#354838',
  termFg: '#d4e3d6',
  inviteFg: '#96b49b',
  badgeGoodBg: '#dcc3a1',
  badgeGoodFg: '#2b2b2a',
  badgeGwiinBg: '#543e1e',
  badgeGwiinFg: '#eddbc4',
  badgeGisinBg: '#424340',
  badgeGisinFg: '#dededc',
  badgeOrdinaryBorder: '#5b5b57',
  badgeOrdinaryFg: '#ababa7',
  calendarGoodBg: '#352917',
  calendarCautionBg: '#2b2b2a',
  calendarLevelGreat: '#4d3201',
  calendarLevelGood: '#413626',
  calendarLevelCaution: '#2a2a29',
  calendarWeekdaySun: '#f7ccc6',
  calendarWeekdaySat: '#ead4b3',
  fillSoft: '#424340',
  highlightBg: '#1b1b1a',
  inverseBg: '#eeeeed',
  inverseFg: '#2b2b2a',
  disabledBg: '#424340',
  disabledFg: '#8f908b',
  sealKnock: '#2b2b2a',
  sealOnSoft: '#d4e3d6',
  sealFill: '#b8cebc',
  sealSoft: 'rgba(212, 227, 214, 0.28)',
  tagGoodBg: '#543e1e',
  tagGoodFg: '#eddbc4',
  tagBadBg: '#424340',
  tagBadFg: '#dededc',
  tagNeutralBorder: '#5b5b57',
  tagNeutralFg: '#ababa7',
  timelineEntry: '#5b5b57',
  timelineLine: '#424340',
  timeDay: '#dea645',
  timeNight: '#8fa9d1',
  chipBg: 'rgba(255, 255, 255, 0.08)',
  swatchBorder: 'rgba(238, 238, 237, 0.28)',
  statusBg: '#354838',
  statusFg: '#d4e3d6',
  scrim: 'rgba(0, 0, 0, 0.5)',
  barBg: 'rgba(43, 43, 42, 0.62)',
  skeletonBone: 'rgba(238, 238, 237, 0.08)',
  ohaengWoodBg: '#213321',
  ohaengWoodFg: '#c4e1c4',
  ohaengWoodGlyph: '#c4e1c4',
  ohaengFireBg: '#402623',
  ohaengFireFg: '#f7ccc6',
  ohaengFireGlyph: '#f7ccc6',
  ohaengEarthBg: '#392b16',
  ohaengEarthFg: '#ead4b3',
  ohaengEarthGlyph: '#ead4b3',
  ohaengMetalBg: '#d5d8db',
  ohaengMetalFg: '#2d343a',
  ohaengMetalBorder: '#d5d8db',
  ohaengMetalGlyph: '#d5d8db',
  ohaengWaterBg: '#0a1018',
  ohaengWaterFg: '#dadee5',
  ohaengWaterBorder: '#3c434d',
  ohaengWaterGlyph: '#dadee5',
};
/** 글자 스타일. 영어는 한국어 값을 씁니다. */
export interface TypeTokens {
  /** 카드 문장 */
  readonly sentenceCard: TypeStyle;
  /** 일반 본문 (일기, 풀이) */
  readonly sentenceBody: TypeStyle;
  /** 큰 제목 */
  readonly display: TypeStyle;
  /** 화면 제목 */
  readonly title: TypeStyle;
  /** 소제목 */
  readonly subtitle: TypeStyle;
  /** 버튼·탭 */
  readonly labelLg: TypeStyle;
  /** 칩·배지 */
  readonly labelMd: TypeStyle;
  /** 캡션·날짜 */
  readonly captionMd: TypeStyle;
  /** 원국표 칸 아래 표기 */
  readonly captionSm: TypeStyle;
  /** 배너, 이유 한 줄, 도움말, 칩 설명 */
  readonly captionLg: TypeStyle;
  /** 캘린더 날짜 (고정폭 숫자) */
  readonly numericCalendar: TypeStyle;
  /** 대운·세운 표의 나이·연도 (고정폭 숫자) */
  readonly numericTable: TypeStyle;
  /** 원국표 한자 */
  readonly hanjaPillar: TypeStyle;
  /** 확인 창 본문, 설정 줄, 일정 줄, 행 머리 표의 값 */
  readonly bodyUi: TypeStyle;
}
export const koType: TypeTokens = {
  sentenceCard: {
    fontFamily: 'Gowun Dodum',
    fontSize: 17,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 28.05,
  },
  sentenceBody: {
    fontFamily: 'Gowun Dodum',
    fontSize: 15,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 24,
  },
  display: {
    fontFamily: 'Pretendard',
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.48,
    lineHeight: 30,
  },
  title: {
    fontFamily: 'Pretendard',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  subtitle: {
    fontFamily: 'Pretendard',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.32,
    lineHeight: 22.4,
  },
  labelLg: {
    fontFamily: 'Pretendard',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.28,
    lineHeight: 18.2,
  },
  labelMd: {
    fontFamily: 'Pretendard',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: -0.26,
    lineHeight: 16.9,
  },
  captionMd: {
    fontFamily: 'Pretendard',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: -0.24,
    lineHeight: 15.6,
  },
  captionSm: {
    fontFamily: 'Pretendard',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: -0.22,
    lineHeight: 14.3,
  },
  captionLg: {
    fontFamily: 'Pretendard',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: -0.26,
    lineHeight: 18.85,
  },
  numericCalendar: {
    fontFamily: 'Pretendard',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 16.8,
    fontVariant: ['tabular-nums'],
  },
  numericTable: {
    fontFamily: 'Pretendard',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 16.9,
    fontVariant: ['tabular-nums'],
  },
  hanjaPillar: {
    fontFamily: 'Pretendard JP',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 17,
  },
  bodyUi: {
    fontFamily: 'Pretendard',
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: -0.28,
    lineHeight: 21,
  },
};
export const jaType: TypeTokens = {
  sentenceCard: {
    fontFamily: 'Zen Maru Gothic',
    fontSize: 17,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 29.75,
  },
  sentenceBody: {
    fontFamily: 'Zen Maru Gothic',
    fontSize: 15,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 25.5,
  },
  display: {
    fontFamily: 'Pretendard JP',
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 30,
  },
  title: {
    fontFamily: 'Pretendard JP',
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 26,
  },
  subtitle: {
    fontFamily: 'Pretendard JP',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 22.4,
  },
  labelLg: {
    fontFamily: 'Pretendard JP',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 18.2,
  },
  labelMd: {
    fontFamily: 'Pretendard JP',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 16.9,
  },
  captionMd: {
    fontFamily: 'Pretendard JP',
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 15.6,
  },
  captionSm: {
    fontFamily: 'Pretendard JP',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 14.3,
  },
  captionLg: {
    fontFamily: 'Pretendard JP',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 18.85,
  },
  numericCalendar: {
    fontFamily: 'Pretendard JP',
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 16.8,
    fontVariant: ['tabular-nums'],
  },
  numericTable: {
    fontFamily: 'Pretendard JP',
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0,
    lineHeight: 16.9,
    fontVariant: ['tabular-nums'],
  },
  hanjaPillar: {
    fontFamily: 'Pretendard JP',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0,
    lineHeight: 17,
  },
  bodyUi: {
    fontFamily: 'Pretendard JP',
    fontSize: 14,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 21,
  },
};
/** 글꼴 묶음. 앞 글꼴에 없는 글자를 다음 글꼴로 그립니다. */
export interface FontFamilyTokens {
  readonly sentence: FontFamilyList;
  readonly ui: FontFamilyList;
  readonly hanja: FontFamilyList;
}
export const koFontFamilies: FontFamilyTokens = {
  sentence: ['Gowun Dodum', 'Pretendard', 'sans-serif'],
  ui: ['Pretendard', 'sans-serif'],
  hanja: ['Pretendard JP', 'Myungli Hanja Supplement', 'sans-serif'],
};
export const jaFontFamilies: FontFamilyTokens = {
  sentence: ['Zen Maru Gothic', 'Pretendard JP', 'Myungli Hanja Supplement', 'sans-serif'],
  ui: ['Pretendard JP', 'Myungli Hanja Supplement', 'sans-serif'],
  hanja: ['Pretendard JP', 'Myungli Hanja Supplement', 'sans-serif'],
};
/** 그라데이션. `cssGradient`로 그립니다. */
export interface GradientTokens {
  /** 길흉판정 위치 막대(fortune-verdict). 왼쪽 조심할 날에서 오른쪽 잘 풀리는 날로(1.4.0) */
  readonly verdictTrack: GradientToken;
  /** 데일리 카드·온보딩·공유 이미지에만 씁니다. 단색으로 바뀌어도 깨지지 않게 씁니다 */
  readonly today: GradientToken;
  /** 열린 근거 표시(D118, V111): 반짝임 띠, 모션 줄이기 때 구역 제목 글자와 왼쪽 선, 열린 날 근거 아이콘, 열림 꼬리표 테두리, 광고 제거권 사용 중. 세이지 → 자색 → 산호이고 가운데 자색이 유료 열림의 색(1.11.0, V136, 1.7.0의 금빛을 바꿈). 멈춤 색마다 bg.base, bg.sheet 위 글자 대비 4.5:1 이상(1.7.0) */
  readonly unlocked: GradientToken;
}
export const lightGradients: GradientTokens = {
  verdictTrack: {
    angle: 90,
    stops: [
      { color: '#d4d4d3', position: 0 },
      { color: '#ffe6c5', position: 1 },
    ],
  },
  today: {
    angle: 160,
    stops: [
      { color: '#eef4ef', position: 0 },
      { color: '#fbefee', position: 1 },
    ],
  },
  unlocked: {
    angle: 90,
    stops: [
      { color: '#47634c', position: 0 },
      { color: '#7a5b9c', position: 0.5 },
      { color: '#a75c53', position: 1 },
    ],
  },
};
export const darkGradients: GradientTokens = {
  verdictTrack: {
    angle: 90,
    stops: [
      { color: '#2a2a29', position: 0 },
      { color: '#4d3201', position: 1 },
    ],
  },
  today: {
    angle: 160,
    stops: [
      { color: '#162017', position: 0 },
      { color: '#271818', position: 1 },
    ],
  },
  unlocked: {
    angle: 90,
    stops: [
      { color: '#96b49b', position: 0 },
      { color: '#cdadf4', position: 0.5 },
      { color: '#d79990', position: 1 },
    ],
  },
};
/** 간격(dp). */
export const space = {
  s2: 2,
  s4: 4,
  s8: 8,
  s12: 12,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
  s48: 48,
} as const;
/** 모서리 반경(dp). */
export const radii = { xs: 4, sm: 8, md: 12, lg: 20, xl: 28, full: 9999 } as const;
/** 선 굵기(dp). */
export const borders = { hairline: 0.5 } as const;
/** 아이콘 크기 단계(dp). */
export const iconSizes = { s16: 16, s20: 20, s24: 24, s28: 28 } as const;
/** 움직임 시간(ms), 곡선(`Easing.bezier`의 인자), 이동 거리(dp). */
export const motion = {
  short: 200,
  fade: 280,
  medium: 320,
  select: 340,
  long: 420,
  stamp: 520,
  breathe: 1800,
  toastHold: 2500,
  pageDuration: 320,
  glint: 2600,
  open: 700,
  seep: [0.2, 0.7, 0.2, 1],
  enter: [0.2, 0.8, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  stampPress: [0.5, 0, 0.9, 0.6],
  standard: [0.4, 0, 0.2, 1],
  pageEasing: [0.2, 0.8, 0.2, 1],
  pageOffset: 24,
} as const;
/** 그림자(`boxShadow`). */
export const shadows = {
  raised: [
    { offsetX: 0, offsetY: 4, blurRadius: 16, spreadDistance: 0, color: 'rgba(43, 43, 42, 0.14)' },
  ],
} as const;
