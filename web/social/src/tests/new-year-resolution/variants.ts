// 신년 목표 변형(AQ1-WB1): v1과 v2는 화면과 결과(49개, 그림, 결과 문장)가 같고 문항과 점수표만 다릅니다.
// 페이지가 루트 요소의 data-test-id로 변형을 알리고, 브라우저 스크립트가 여기서 판정 모델을 찾습니다(Node API 없음).
import type { GoalModel } from "@myungli/quiz";
import type { BirthAt, ShareShape } from "../types.ts";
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

/** 결과지 배치. v2는 추천 목표 중심으로 다시 세운 결과지(AQ2 F4~F8, design 신년 목표 README "v2 결과지"), v1은 그대로(E13). */
export type ResultLayout = "v1" | "v2";

export function resultLayout(testId: ResolutionTestId): ResultLayout {
  return testId === TEST_ID_V2 ? "v2" : "v1";
}

/** v2만 앱 유도 버튼을 바꿉니다(하단 앱 막대와 먹색 7칸 앱 버튼, AQ1-DS1). v1은 그대로(E6). */
export function hasAppBar(testId: ResolutionTestId): boolean {
  return testId === TEST_ID_V2;
}

/** 생년월일 장의 자리. v2는 마지막 문항 뒤, 결과 앞(AQ2 F1). v1은 그대로 문항 앞(E13). */
export function birthAt(testId: ResolutionTestId): BirthAt {
  return testId === TEST_ID_V2 ? "last" : "first";
}

/**
 * 선택지가 "내가 하는 말"인 문항 번호(0부터). 선택지 앞에 말풍선 아이콘을 두고 글 자리는 `question.speech`입니다
 * (design 신년 목표 README "AQ6 고침", AQ6-DS1). 원고 형식은 그대로라 어느 문항인지는 web이 여기 둡니다. v1은 없음(E13).
 */
export function speechQuestions(testId: ResolutionTestId): readonly number[] {
  return testId === TEST_ID_V2 ? [5] : [];
}

/** 공유 시트에 넘길 글과 주소의 모양. v2는 글 하나로(AQ2-WB2, 카카오톡 줄바꿈 F10), v1은 그대로(E13). */
export function shareShape(testId: ResolutionTestId): ShareShape {
  return testId === TEST_ID_V2 ? "oneText" : "separate";
}

/** 페이지 루트의 data-test-id. 없거나 모르는 값이면 throw. */
export function rootTestId(root: HTMLElement): ResolutionTestId {
  const testId = root.dataset.testId;
  if (!isResolutionTestId(testId)) throw new Error(`신년 목표 테스트 id가 아님: ${testId}`);
  return testId;
}
