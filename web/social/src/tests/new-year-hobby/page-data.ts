// 빌드 때 페이지마다 브라우저 데이터를 만듭니다.
import type { HobbyClientData } from "./client-data.ts";
import { resultImage } from "./images.ts";
import { loadNewYearHobby } from "./load.ts";

export function clientData(pageResultId: string | null): HobbyClientData {
  const content = loadNewYearHobby();
  const pairLines: Record<string, string> = {};
  if (pageResultId !== null) {
    for (const pair of content.pairs) {
      if (pair.a === pageResultId) pairLines[pair.b] = pair.line;
      else if (pair.b === pageResultId) pairLines[pair.a] = pair.line;
    }
  }
  return {
    ui: content.ui,
    results: content.results.map((result) => ({
      id: result.id,
      name: result.name,
      groupName: result.groupName,
      scene: result.scene,
      element: result.element,
      image: resultImage(result.id).src,
    })),
    saju: content.saju,
    pairLines,
  };
}

/** <script type="application/json">에 싣는 JSON. 문장에 `</script>`나 `<!--`가 있어도 깨지지 않게 `<`를 바꿉니다. */
export function scriptJson(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
