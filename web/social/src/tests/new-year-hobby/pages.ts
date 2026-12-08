// 변형마다 같은 페이지 파일 모양(AQ1): 결과 페이지 경로 목록과 결과 링크 미리보기 그림 응답을 만듭니다(Node 전용).
import type { APIRoute, GetStaticPaths } from "astro";
import { cachedPng } from "../../og/cache.ts";
import { renderResultOg, type OgResult } from "../../og/render.ts";
import type { ResultPage } from "../types.ts";
import { loadNewYearHobby } from "./load.ts";
import type { HobbyTestId } from "./variants.ts";

/** 결과 페이지(그리고 og.png) 경로: 결과 id마다 하나. */
export function hobbyResultPaths(testId: HobbyTestId): ReturnType<GetStaticPaths> {
  return loadNewYearHobby(testId).results.map((result) => ({ params: { result: result.id }, props: { result } }));
}

/** 결과마다 링크 미리보기 그림. 출처 글은 design 명세의 "2027 신년 취미 테스트" 자리이고 문장은 writing ui.title입니다. */
export function hobbyOgRoute(testId: HobbyTestId): APIRoute<{ result: ResultPage }> {
  return async ({ props }) => {
    const { result } = props;
    const og: OgResult = { groupName: result.groupName, name: result.name, scene: result.scene, imagePath: result.imagePath, source: loadNewYearHobby(testId).ui.title };
    const png = await cachedPng(og, [og.imagePath], () => renderResultOg(og));
    return new Response(png, { headers: { "Content-Type": "image/png" } });
  };
}
