// 신년 리포트 본문. server `openapi.yaml`의 `NewYearReport`에서 화면이 쓰는 필드입니다.
export type LuckLevel = "very_good" | "good" | "neutral" | "caution";
export type Stem = "gap" | "eul" | "byeong" | "jeong" | "mu" | "gi" | "gyeong" | "sin" | "im" | "gye";
export type Branch = "ja" | "chuk" | "in" | "myo" | "jin" | "sa" | "o" | "mi" | "shin" | "yu" | "sul" | "hae";
export type Direction = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

export interface Pillar {
  readonly stem: Stem;
  readonly branch: Branch;
}

export interface RenderedText {
  readonly segments: readonly { readonly text: string }[];
  /** 첫 문장이 앞에서 몇 조각인지. 계약 1.21.0 전에 만든 리포트에는 없습니다. */
  readonly leadCount?: number;
}

/** 날짜는 모두 2027-02-04 모양이고, end는 마지막 날을 포함합니다. */
export interface Period {
  readonly start: string;
  readonly end: string;
}

export interface Natal {
  /** 태어난 시간을 모르면 hour가 없습니다. */
  readonly pillars: { readonly year: Pillar; readonly month: Pillar; readonly day: Pillar; readonly hour?: Pillar };
  /** 해가 입춘에 바뀌어 평소 아는 띠와 다를 수 있다는 글. 그런 사람에게만 있습니다. */
  readonly yearNote?: RenderedText;
  readonly paragraphs: readonly RenderedText[];
}

export interface Daeun {
  readonly period?: { readonly pillar: Pillar; readonly startYear: number; readonly endYear: number };
  readonly paragraphs: readonly RenderedText[];
}

/** 올해의 글자와 내 사주의 글자가 만나는 이야기 */
export interface Meeting {
  /** stem_hap, branch_hap, chung, hyeong. 열린 enum입니다. */
  readonly kind: string;
  /** year_branch처럼 기둥과 글자의 자리 */
  readonly natalPosition: string;
  readonly text: RenderedText;
}

export interface Theme {
  readonly title: RenderedText;
  readonly paragraphs: readonly RenderedText[];
  readonly meetings: readonly Meeting[];
}

export interface NotableMonth extends Period {
  readonly kind: "good" | "busy" | "caution";
  readonly text?: RenderedText;
}

export const TOPIC_NAMES = ["work", "money", "people", "rest"] as const;
export type TopicName = (typeof TOPIC_NAMES)[number];

export interface Topic {
  /** 열린 enum: 모르는 주제는 건너뜁니다. */
  readonly topic: string;
  readonly paragraphs: readonly RenderedText[];
  readonly notableMonths: readonly NotableMonth[];
}

export interface Month extends Period {
  readonly pillar: Pillar;
  readonly flow: "good" | "neutral" | "caution";
  /** 리포트를 만든 날에 이미 끝난 달(계약 1.22.0) */
  readonly past?: boolean;
  readonly text: RenderedText;
  /** 이달의 글자가 사주의 글자와 만나는 이야기. 없는 달이 많고, 계약 1.20.0 전에 만든 리포트에서는 text 끝에 들어 있습니다. */
  readonly meeting?: { readonly text: RenderedText };
}

export interface Day {
  readonly date: string;
  readonly luckLevel: LuckLevel;
}

export interface YearCalendar {
  readonly text: RenderedText;
  readonly counts: { readonly veryGood: number; readonly good: number; readonly neutral: number; readonly caution: number };
  /** counts를 세기 시작한 날(계약 1.22.0). 없으면 이 해의 첫날입니다. */
  readonly countsFrom?: string;
  readonly days: readonly Day[];
}

/** 한눈에의 달 하나. 그런 달이 없으면 start와 end가 함께 없고, text가 없다고 말합니다. */
export interface GlanceMonth extends Partial<Period> {
  readonly text: RenderedText;
  /** 함께 보일 때. 잇따르는 달은 한 덩이입니다(계약 1.23.0). */
  readonly periods?: readonly Period[];
}

/** 머리말과, 비슷한 달마다의 글 */
interface SimilarMonths {
  readonly text: RenderedText;
  readonly months: readonly (Period & { readonly text: RenderedText })[];
}

export interface GlanceGood extends GlanceMonth {
  /** 비슷하게 좋은 달과 그 글(계약 1.23.0). 없으면 필드도 없습니다. */
  readonly similar?: SimilarMonths;
  /** 남은 달에 좋은 달이 없을 때, 지나온 달 가운데 가장 좋았던 달(계약 1.23.0) */
  readonly passed?: Period;
}

export interface GlanceCaution extends GlanceMonth {
  /** 조심할 때가 떨어진 둘일 때만. 다른 기간의 가장 조심할 달과 그 글입니다(계약 1.25.0). */
  readonly similar?: SimilarMonths;
}

/** 한 해를 한눈에(계약 1.22.0). 늘 석 줄입니다. */
export interface Glance {
  readonly good: GlanceGood;
  readonly caution: GlanceCaution;
  readonly remember: RenderedText;
}

/** 그날에만 붙는 한마디. 조심할 때 안에 들 때처럼 말할 것이 있을 때만 있습니다(계약 1.24.0). */
interface WithNote {
  readonly text: RenderedText;
  readonly note?: RenderedText;
}

/** 없는 종류는 필드가 없습니다. */
export interface SpecialDays {
  readonly best?: WithNote & { readonly date: string };
  readonly trip?: WithNote & Period & { readonly direction: Direction };
  readonly promise?: WithNote & { readonly dates: readonly string[] };
  readonly sameName?: { readonly date: string; readonly luckLevel: LuckLevel; readonly text: RenderedText };
}

export const TAG_FAMILIES = ["money", "work", "learning", "expression", "people", "helper", "movement", "attention", "focus", "timing", "fresh_start"] as const;

/** 사람마다 다른 특별한 날(계약 1.21.0). 날, 이어지는 기간, 한 해 가운데 하나를 말합니다. */
export interface ReportTag extends WithNote {
  /** 열린 enum: 모르는 종류여도 갈래를 알면 보입니다. */
  readonly kind: string;
  /** 열린 enum: 모르는 갈래면 건너뜁니다. */
  readonly family: string;
  readonly title: RenderedText;
  /** 한 해를 말하면 없습니다. */
  readonly count?: { readonly value: number; readonly unit: "day" | "month" };
  /** 드는 날 가운데 고른 날 셋까지. 기간이나 한 해를 말하면 비어 있습니다. */
  readonly dates: readonly string[];
  /** 드는 날 전부. 날을 말하는 이름표에만 있습니다. */
  readonly allDates?: readonly string[];
  readonly period?: Period;
  /** period와 길이가 같은 때 전부(계약 1.23.0) */
  readonly allPeriods?: readonly Period[];
  readonly rarity?: { readonly oneIn: number };
}

export interface NewYearReport extends Period {
  readonly headline: RenderedText;
  /** 전에 만든 리포트에는 없습니다. */
  readonly glance?: Glance;
  readonly natal: Natal;
  readonly daeun: Daeun;
  readonly theme: Theme;
  readonly topics: readonly Topic[];
  readonly months: readonly Month[];
  /** 남은 달의 머리글. 끝난 달이 있을 때만 있습니다(계약 1.23.0). */
  readonly monthsAhead?: RenderedText;
  /** 지나온 달을 묶는 글. 끝난 달이 셋 이상일 때만 있습니다(계약 1.23.0). */
  readonly monthsPast?: RenderedText;
  readonly calendar: YearCalendar;
  readonly specialDays: SpecialDays;
  /** 0~4개. 전에 만든 리포트에는 없습니다. */
  readonly tags?: readonly ReportTag[];
  readonly rarity?: { readonly oneIn: number; readonly under: boolean; readonly text: RenderedText };
  readonly wrap: RenderedText;
}
