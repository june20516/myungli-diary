// 신년 목표 변형(AQ1-WB1): v1과 v2는 화면과 결과(49개, 그림, 결과 문장)가 같고 문항과 점수표만 다릅니다.
// 페이지가 루트 요소의 data-test-id로 변형을 알리고, 브라우저 스크립트가 여기서 판정 모델을 찾습니다(Node API 없음).
import type { GoalModel } from "@myungli/quiz";
import { TEST_ID } from "./client-data.ts";
import { MODEL, MODEL_V2 } from "./model.ts";

export const TEST_ID_V2 = "new-year-resolution-v2";

export const RESOLUTION_TEST_IDS = [TEST_ID, TEST_ID_V2] as const;
export type ResolutionTestId = (typeof RESOLUTION_TEST_IDS)[number];

const MODELS: Readonly<Record<ResolutionTestId, GoalModel>> = { [TEST_ID]: MODEL, [TEST_ID_V2]: MODEL_V2 };

export function isResolutionTestId(value: string | undefined): value is ResolutionTestId {
  return (RESOLUTION_TEST_IDS as readonly (string | undefined)[]).includes(value);
}

export function resolutionModel(testId: ResolutionTestId): GoalModel {
  return MODELS[testId];
}

/** v2만 앱 유도 버튼을 바꿉니다(하단 앱 막대와 먹색 7칸 앱 버튼, AQ1-DS1). v1은 그대로(E6). */
export function hasAppBar(testId: ResolutionTestId): boolean {
  return testId === TEST_ID_V2;
}

/** 페이지 루트의 data-test-id. 없거나 모르는 값이면 throw. */
export function rootTestId(root: HTMLElement): ResolutionTestId {
  const testId = root.dataset.testId;
  if (!isResolutionTestId(testId)) throw new Error(`신년 목표 테스트 id가 아님: ${testId}`);
  return testId;
}
