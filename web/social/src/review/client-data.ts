// 문장 검토 도구 페이지에 싣는 데이터의 모양(브라우저와 빌드 공용).
import type { CopyEntry } from "./copy-index.ts";
import type { ReviewTestId } from "./plan.ts";

export const REVIEW_DATA_ID = "review-data";

export interface ReviewPageData {
  readonly testId: ReviewTestId;
  readonly title: string;
  readonly questionCount: number;
  readonly results: readonly { readonly id: string; readonly name: string }[];
  readonly copy: readonly CopyEntry[];
}
