// 사이트 전체 글자의 부분 집합 웹 글꼴. 빌드 때 정적 파일로 만듭니다.
import type { APIRoute, GetStaticPaths } from "astro";
import { socialFonts } from "../../fonts.ts";

export const getStaticPaths: GetStaticPaths = async () =>
  (await socialFonts()).map((font) => ({ params: { name: font.fileName.replace(/\.woff2$/, "") }, props: { data: font.data } }));

export const GET: APIRoute<{ data: Uint8Array<ArrayBuffer> }> = ({ props }) =>
  new Response(props.data, { headers: { "Content-Type": "font/woff2" } });
