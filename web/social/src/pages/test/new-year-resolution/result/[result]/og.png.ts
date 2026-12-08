// 신년 목표 결과마다 링크 미리보기 그림(1200x630). 주 결과(그림, 이름, 장면)와 머리 saveHeader만 담습니다(메모 3절).
import type { APIRoute, GetStaticPaths } from "astro";
import { join } from "node:path";
import { DESIGN_QUIZ_DIR } from "../../../../../config/paths.ts";
import { cachedPng } from "../../../../../og/cache.ts";
import { renderResolutionOg } from "../../../../../og/resolution.ts";
import { TEST_ID } from "../../../../../tests/new-year-resolution/client-data.ts";
import { loadNewYearResolution, type ResolutionResult } from "../../../../../tests/new-year-resolution/load.ts";

export const getStaticPaths: GetStaticPaths = () => loadNewYearResolution().results.map((result) => ({ params: { result: result.id }, props: { result } }));

export const GET: APIRoute<{ result: ResolutionResult }> = async ({ props }) => {
  const saveHeader = loadNewYearResolution().ui.saveHeader;
  // 결과 그림과 소품(테이프, 연필, 별, 쪽지, 종이)이 이 그림의 파일 입력입니다.
  const files = [props.result.imagePath, join(DESIGN_QUIZ_DIR, TEST_ID, "props")];
  const png = await cachedPng({ result: props.result, saveHeader }, files, () => renderResolutionOg(props.result, saveHeader));
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
