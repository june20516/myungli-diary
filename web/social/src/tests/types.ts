import type { Element, StemPinyin } from "@myungli/saju";

export interface FriendLine {
  readonly with: string;
  readonly line: string;
}

/** 결과 하나의 페이지 내용(writing 문장, design 이름과 그림). */
export interface ResultPage {
  readonly id: string;
  readonly group: string;
  readonly groupName: string;
  readonly name: string;
  readonly scene: string;
  readonly why: readonly string[];
  readonly step: string;
  readonly friends: readonly FriendLine[];
  /** design 그림 파일 절대 경로(webp). */
  readonly imagePath: string;
  readonly element: Element;
}

export interface Question {
  readonly text: string;
  readonly options: readonly string[];
}

export interface YearLine {
  readonly stem: string;
  readonly tenGod: string;
  readonly text: string;
}

export interface SajuCopy {
  readonly why: Readonly<Record<Element, string>>;
  readonly filled: Readonly<Record<Element, string>>;
  readonly stronger: Readonly<Record<Element, string>>;
  readonly year: Readonly<Record<StemPinyin, YearLine>>;
}

export interface PairLine {
  readonly a: string;
  readonly b: string;
  readonly case: string;
  readonly line: string;
}

/** 생년월일 장의 자리. first: 시작 → 생년월일 → 문항. last: 시작 → 문항 → 생년월일 → 결과(v2, AQ2 F1). */
export type BirthAt = "first" | "last";

/**
 * 공유 시트에 글과 주소를 넘기는 모양(AQ2-WB2).
 * separate: text와 url을 따로(v1 그대로). iOS WebKit은 둘을 별개 항목으로 넘겨 받는 앱이 이어 붙이며 줄을 바꿀 수 있습니다.
 * oneText: "글 주소"를 text 하나로(v2). Android Chrome이 text와 url을 공백 하나로 잇는 것과 같은 모양이 모든 OS에서 갑니다.
 */
export type ShareShape = "separate" | "oneText";
