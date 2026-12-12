// 문장 검토 도구 페이지에 싣는 데이터의 모양(브라우저와 빌드 공용).
import type { CopyEntry } from "./copy-index.ts";
import type { PairLine } from "./pair-list.ts";
import type { ReviewTestId } from "./plan.ts";

export const REVIEW_DATA_ID = "review-data";

export interface ReviewPageData {
  readonly testId: ReviewTestId;
  readonly title: string;
  readonly questionCount: number;
  readonly results: readonly { readonly id: string; readonly name: string }[];
  readonly copy: readonly CopyEntry[];
  /** 짝 문장 목록(빠른 검토)용 원고 짝. 짝 문장이 없는 테스트(신년 목표)는 빈 목록. */
  readonly pairs: readonly PairLine[];
}
