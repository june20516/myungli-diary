// 신년 목표 결과마다 링크 미리보기 그림(1200x630). 주 결과(그림, 이름, 장면)와 머리 saveHeader만 담습니다(메모 3절).
import type { APIRoute, GetStaticPaths } from "astro";
import { renderResolutionOg } from "../../../../../og/resolution.ts";
import { loadNewYearResolution, type ResolutionResult } from "../../../../../tests/new-year-resolution/load.ts";

export const getStaticPaths: GetStaticPaths = () => loadNewYearResolution().results.map((result) => ({ params: { result: result.id }, props: { result } }));

export const GET: APIRoute<{ result: ResolutionResult }> = async ({ props }) => {
  const png = await renderResolutionOg(props.result, loadNewYearResolution().ui.saveHeader);
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
