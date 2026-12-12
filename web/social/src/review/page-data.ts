// 문장 검토 도구 페이지 데이터(빌드 때, Node 전용): 테스트 주소, 결과 목록, 펼친 원고.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { WRITING_SOCIAL_DIR } from "../config/paths.ts";
import { socialConfig } from "../config/site.ts";
import { loadNewYearHobby } from "../tests/new-year-hobby/load.ts";
import { loadNewYearResolution } from "../tests/new-year-resolution/load.ts";
import { TEST_ID_V2 as RESOLUTION_V2 } from "../tests/new-year-resolution/variants.ts";
import type { ReviewPageData } from "./client-data.ts";
import { flattenCopy } from "./copy-index.ts";
import { REVIEW_TEST_IDS, type ReviewTestId } from "./plan.ts";

/** prod 빌드에는 검토 도구 경로를 만들지 않습니다(E12). */
export const reviewEnabled = (): boolean => !socialConfig.indexable;

/** 검토 도구가 다루는 테스트. prod면 빈 목록. */
export const reviewTestIds = (): readonly ReviewTestId[] => (reviewEnabled() ? REVIEW_TEST_IDS : []);

export function reviewPageData(testId: ReviewTestId): ReviewPageData {
  const copy = flattenCopy(JSON.parse(readFileSync(join(WRITING_SOCIAL_DIR, testId, "ko.json"), "utf8")));
  const content = testId === RESOLUTION_V2 ? loadNewYearResolution(testId) : loadNewYearHobby(testId);
  const pairs = "pairs" in content ? content.pairs.map(({ a, b, line }) => ({ a, b, line })) : [];
  return {
    testId,
    title: content.ui.title,
    questionCount: content.questions.length,
    results: content.results.map((result) => ({ id: result.id, name: result.name })),
    copy,
    pairs,
  };
}
