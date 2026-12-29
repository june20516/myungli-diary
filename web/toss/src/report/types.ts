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
  readonly paragraphs: readonly RenderedText[];
}

export interface Daeun {
  readonly period?: { readonly pillar: Pillar; readonly startYear: number; readonly endYear: number };
  readonly paragraphs: readonly RenderedText[];
}

export interface Theme {
  readonly title: RenderedText;
  readonly paragraphs: readonly RenderedText[];
  readonly meetings: readonly { readonly text: RenderedText }[];
}

export interface NotableMonth extends Period {
  readonly kind: "good" | "busy" | "caution";
  readonly text?: RenderedText;
}

export interface Topic {
  /** 열린 enum: 모르는 주제는 건너뜁니다. */
  readonly topic: string;
  readonly paragraphs: readonly RenderedText[];
  readonly notableMonths: readonly NotableMonth[];
}

export interface Month extends Period {
  readonly pillar: Pillar;
  readonly flow: "good" | "neutral" | "caution";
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
  readonly days: readonly Day[];
}

/** 없는 종류는 필드가 없습니다. */
export interface SpecialDays {
  readonly best?: { readonly date: string; readonly text: RenderedText };
  readonly trip?: Period & { readonly direction: Direction; readonly text: RenderedText };
  readonly promise?: { readonly dates: readonly string[]; readonly text: RenderedText };
  readonly sameName?: { readonly date: string; readonly text: RenderedText };
}

export interface NewYearReport extends Period {
  readonly headline: RenderedText;
  readonly natal: Natal;
  readonly daeun: Daeun;
  readonly theme: Theme;
  readonly topics: readonly Topic[];
  readonly months: readonly Month[];
  readonly calendar: YearCalendar;
  readonly specialDays: SpecialDays;
  readonly rarity?: { readonly oneIn: number; readonly under: boolean; readonly text: RenderedText };
  readonly wrap: RenderedText;
}
