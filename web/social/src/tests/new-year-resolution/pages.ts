// 변형마다 같은 페이지 파일 모양(AQ1-WB1): 결과 페이지 경로 목록과 결과 링크 미리보기 그림 응답을 만듭니다(Node 전용).
import type { APIRoute, GetStaticPaths } from "astro";
import { join } from "node:path";
import { DESIGN_QUIZ_DIR } from "../../config/paths.ts";
import { cachedPng } from "../../og/cache.ts";
import { renderResolutionOg } from "../../og/resolution.ts";
import { TEST_ID } from "./client-data.ts";
import { loadNewYearResolution, type ResolutionResult } from "./load.ts";
import type { ResolutionTestId } from "./variants.ts";

/** 결과 페이지(그리고 og.png) 경로: 결과 id마다 하나. */
export function resolutionResultPaths(testId: ResolutionTestId): ReturnType<GetStaticPaths> {
  return loadNewYearResolution(testId).results.map((result) => ({ params: { result: result.id }, props: { result } }));
}

/** 결과마다 링크 미리보기 그림(1200x630). 주 결과(그림, 이름, 장면)와 머리 saveHeader만 담습니다(메모 3절). */
export function resolutionOgRoute(testId: ResolutionTestId): APIRoute<{ result: ResolutionResult }> {
  return async ({ props }) => {
    const saveHeader = loadNewYearResolution(testId).ui.saveHeader;
    // 결과 그림과 소품(테이프, 연필, 별, 쪽지, 종이)이 이 그림의 파일 입력입니다. 소품은 v1 design 자산을 함께 씁니다.
    const files = [props.result.imagePath, join(DESIGN_QUIZ_DIR, TEST_ID, "props")];
    const png = await cachedPng({ result: props.result, saveHeader }, files, () => renderResolutionOg(props.result, saveHeader));
    return new Response(png, { headers: { "Content-Type": "image/png" } });
  };
}
