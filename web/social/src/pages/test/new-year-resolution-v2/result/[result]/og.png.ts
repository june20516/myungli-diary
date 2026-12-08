// 신년 목표 v2 결과마다 링크 미리보기 그림(1200x630). 만드는 방법은 v1과 v2가 같습니다(resolutionOgRoute).
import type { GetStaticPaths } from "astro";
import { TEST_ID_V2 } from "../../../../../tests/new-year-resolution/variants.ts";
import { resolutionOgRoute, resolutionResultPaths } from "../../../../../tests/new-year-resolution/pages.ts";

export const getStaticPaths: GetStaticPaths = () => resolutionResultPaths(TEST_ID_V2);
export const GET = resolutionOgRoute(TEST_ID_V2);
