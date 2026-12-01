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
