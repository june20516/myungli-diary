// 빌드 때 페이지마다 브라우저 데이터를 만듭니다.
import { PNG_ICONS } from "@myungli/site-kit";
import type { ResolutionClientData } from "./client-data.ts";
import { SAVE_PROPS, type SavePropName } from "../../scripts/resolution/save-image.ts";
import { propImage, resultImage } from "./images.ts";
import { loadNewYearResolution } from "./load.ts";

export function resolutionClientData(pageResultId: string | null): ResolutionClientData {
  const content = loadNewYearResolution();
  return {
    ui: content.ui,
    targets: content.targets,
    ways: content.ways,
    results: content.results.map((result) => ({
      id: result.id,
      target: result.target,
      way: result.way,
      name: result.name,
      scene: result.scene,
      first: result.first,
      mates: result.mates,
      image: resultImage(result.id).src,
    })),
    weave: content.weave,
    match: content.match,
    why: content.why,
    year: content.year,
    questions: content.questions,
    saveProps: Object.fromEntries(SAVE_PROPS.map((name) => [name, name === "icon" ? PNG_ICONS.large.path : propImage(name).src])) as Record<SavePropName, string>,
    pageResultId,
  };
}
