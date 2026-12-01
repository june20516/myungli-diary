export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export type Stem = (typeof STEMS)[number];

export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
export type Branch = (typeof BRANCHES)[number];

/** 오행 순서. 동률을 가를 때도 이 순서를 씁니다. */
export const ELEMENTS = ["wood", "fire", "earth", "metal", "water"] as const;
export type Element = (typeof ELEMENTS)[number];

export const TEN_GODS = [
  "BIGYEON",
  "GEOPJAE",
  "SIKSIN",
  "SANGGWAN",
  "PYEONJAE",
  "JEONGJAE",
  "PYEONGWAN",
  "JEONGGWAN",
  "PYEONIN",
  "JEONGIN",
] as const;
export type TenGod = (typeof TEN_GODS)[number];

export interface Pillar {
  readonly stem: Stem;
  readonly branch: Branch;
}

export interface BirthTime {
  readonly hour: number;
  readonly minute: number;
}

/** 출생 정보. 시각은 그때 서울 법정 시각(서머타임 포함)이고, 모르면 null입니다. */
export interface BirthInput {
  readonly calendar: "solar" | "lunar";
  readonly year: number;
  readonly month: number;
  readonly day: number;
  /** 음력 윤달이면 true. 양력에서는 무시합니다. */
  readonly isLeapMonth: boolean;
  readonly time: BirthTime | null;
}

export type BirthError = "INVALID_DATE" | "NO_SUCH_LUNAR_DATE" | "OUT_OF_RANGE";

export type ElementWeights = Readonly<Record<Element, number>>;

export interface Chart {
  readonly year: Pillar;
  readonly month: Pillar;
  readonly day: Pillar;
  readonly hour: Pillar | null;
  readonly dayStem: Stem;
  /** 엔진 `element_weights`와 같은 셈법의 오행 분포(소수 6자리로 반올림). */
  readonly elements: ElementWeights;
}

export type ChartResult = { readonly ok: true; readonly chart: Chart } | { readonly ok: false; readonly error: BirthError };
