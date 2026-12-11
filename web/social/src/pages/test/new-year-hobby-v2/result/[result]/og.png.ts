// 신년 취미 v2 결과마다 링크 미리보기 그림(1200x630). 만드는 방법은 v1과 v2가 같습니다(hobbyOgRoute).
import type { GetStaticPaths } from "astro";
import { TEST_ID_V2 } from "../../../../../tests/new-year-hobby/variants.ts";
import { hobbyOgRoute, hobbyResultPaths } from "../../../../../tests/new-year-hobby/pages.ts";

export const getStaticPaths: GetStaticPaths = () => hobbyResultPaths(TEST_ID_V2);
export const GET = hobbyOgRoute(TEST_ID_V2);
