// 빌드 때 결과 페이지마다 브라우저 데이터를 만듭니다(그 결과에 필요한 것만).
import { PNG_ICONS } from "@myungli/site-kit";
import { RESULT_UI_KEYS, TEST_ID, type ClientQuestion, type ResolutionResultData } from "./client-data.ts";
import { propImage, resultImage } from "./images.ts";
import { loadNewYearResolution } from "./load.ts";
import { SAVE_PROPS, type SavePropName } from "./save-props.ts";
import { resolutionModel, type ResolutionTestId } from "./variants.ts";

function pick(record: Readonly<Record<string, string>>, keep: (key: string) => boolean): Record<string, string> {
  return Object.fromEntries(Object.entries(record).filter(([key]) => keep(key)));
}

/** 변형(기본 v1)의 결과 하나에 필요한 브라우저 데이터. */
export function resolutionResultData(resultId: string, testId: ResolutionTestId = TEST_ID): ResolutionResultData {
  const content = loadNewYearResolution(testId);
  const result = content.results.find((entry) => entry.id === resultId);
  if (!result) throw new Error(`모르는 결과 ${resultId}`);
  const ui = Object.fromEntries(
    RESULT_UI_KEYS.map((key) => {
      const text = content.ui[key];
      if (text === undefined) throw new Error(`writing ui.${key}가 없음`);
      return [key, text];
    }),
  );
  const questions: Record<number, ClientQuestion> = {};
  resolutionModel(testId).questions.forEach((choices, index) => {
    const question = content.questions[index];
    if (question && choices.some((choice) => (choice.ways[result.way] ?? 0) > 0)) questions[index] = { text: question.text, options: question.options };
  });
  return {
    ui,
    page: { id: result.id, target: result.target, way: result.way, name: result.name, scene: result.scene, image: resultImage(result.id).src },
    targets: content.targets.map((target) => ({ id: target.id, name: target.name })),
    weave: pick(content.weave, (key) => key.startsWith(`${result.target}|`)),
    match: pick(content.match, (key) => key === result.target),
    why: content.why,
    year: content.year,
    questions,
    saveProps: Object.fromEntries(SAVE_PROPS.map((name) => [name, name === "icon" ? PNG_ICONS.large.path : propImage(name).src])) as Record<SavePropName, string>,
  };
}
