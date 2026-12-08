// 결과마다 링크 미리보기 그림(1200x630). 출처 글은 design 명세의 "2027 신년 취미 테스트" 자리이고 문장은 writing ui.title입니다.
import type { APIRoute, GetStaticPaths } from "astro";
import { cachedPng } from "../../../../../og/cache.ts";
import { renderResultOg, type OgResult } from "../../../../../og/render.ts";
import { loadNewYearHobby } from "../../../../../tests/new-year-hobby/load.ts";
import type { ResultPage } from "../../../../../tests/types.ts";

export const getStaticPaths: GetStaticPaths = () => loadNewYearHobby().results.map((result) => ({ params: { result: result.id }, props: { result } }));

export const GET: APIRoute<{ result: ResultPage }> = async ({ props }) => {
  const { result } = props;
  const og: OgResult = { groupName: result.groupName, name: result.name, scene: result.scene, imagePath: result.imagePath, source: loadNewYearHobby().ui.title };
  const png = await cachedPng(og, [og.imagePath], () => renderResultOg(og));
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
