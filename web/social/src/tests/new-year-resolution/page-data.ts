// 빌드 때 결과 페이지마다 브라우저 데이터를 만듭니다(그 결과에 필요한 것만).
import { PNG_ICONS } from "@myungli/site-kit";
import { RESULT_UI_KEYS, TEST_ID, type ClientQuestion, type ResolutionResultData } from "./client-data.ts";
import { propImage, resultImage } from "./images.ts";
import { displayNewYearResolution } from "./load.ts";
import { SAVE_PROPS, type SavePropName } from "./save-props.ts";
import { testRoutes } from "../../config/routes.ts";
import { NO_SLOTS, slotsForTest } from "../slots.ts";
import { resolutionModel, resultLayout, type ResolutionTestId } from "./variants.ts";

function pick(record: Readonly<Record<string, string>>, keep: (key: string) => boolean): Record<string, string> {
  return Object.fromEntries(Object.entries(record).filter(([key]) => keep(key)));
}

/** 스크립트가 만드는 글 자리. */
const RUNTIME_SLOTS = ["luck.barName", "luck.barLabel"] as const;

function runtimeSlots(testId: ResolutionTestId): Record<string, Record<string, string>> {
  const s = slotsForTest(testId);
  return s === NO_SLOTS ? {} : Object.fromEntries(RUNTIME_SLOTS.map((slot) => [slot, { ...s(slot) }]));
}

/** 변형(기본 v1)의 결과 하나에 필요한 브라우저 데이터. */
export function resolutionResultData(resultId: string, testId: ResolutionTestId = TEST_ID): ResolutionResultData {
  const content = displayNewYearResolution(testId);
  const result = content.results.find((entry) => entry.id === resultId);
  if (!result) throw new Error(`모르는 결과 ${resultId}`);
  const ui = Object.fromEntries(
    RESULT_UI_KEYS.map((key) => {
      const text = content.ui[key];
      if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
      return [key, text];
    }),
  );
  const layout = resultLayout(testId);
  const questions: Record<number, ClientQuestion> = {};
  // 근거 답 칸은 v1에만 있습니다(v2는 "이렇게 답했어요" 칸을 뺌, AQ2 F7).
  if (layout === "v1") resolutionModel(testId).questions.forEach((choices, index) => {
    const question = content.questions[index];
    if (question && choices.some((choice) => (choice.ways[result.way] ?? 0) > 0)) questions[index] = { text: question.text, options: question.options };
  });
  const { resultPath } = testRoutes(testId);
  const byId = new Map(content.results.map((entry) => [entry.id, entry]));
  const goals =
    layout === "v2"
      ? Object.fromEntries(
          content.targets.map((target) => {
            const id = `${target.id}-${result.way}`;
            const goal = byId.get(id);
            if (!goal) throw new Error(`구체 목표 결과 ${id}가 없음`);
            return [target.id, { name: goal.name, path: resultPath(id) }];
          }),
        )
      : {};
  return {
    layout,
    ui,
    page: { id: result.id, target: result.target, way: result.way, name: result.name, scene: result.scene, image: resultImage(result.id).src },
    targets: content.targets.map((target) => ({ id: target.id, name: target.name })),
    goals,
    slots: runtimeSlots(testId),
    weave: pick(content.weave, (key) => key.startsWith(`${result.target}|`)),
    match: pick(content.match, (key) => key === result.target),
    why: content.why,
    year: content.year,
    questions,
    saveProps: Object.fromEntries(SAVE_PROPS.map((name) => [name, name === "icon" ? PNG_ICONS.large.path : propImage(name).src])) as Record<SavePropName, string>,
  };
}
