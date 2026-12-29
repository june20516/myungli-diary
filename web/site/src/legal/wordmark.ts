// 머리 띠의 한국어 워드마크(V145). design 원본에서 고정 크기를 지우고 글자 색을 따르게 바꿉니다.
import { escapeHtml } from "./html.ts";

const FIXED_FILL = 'fill="#2b2b2a"';
const SIZE_ATTRIBUTES = /\s(?:width|height)="[^"]*"/g;

/** 원본 모양이 바뀌어 고칠 자리를 찾지 못하면 오류입니다. 그냥 지나가면 크기나 색이 어긋난 채 나갑니다. */
export function inlineWordmark(svg: string, label: string): string {
  const root = /<svg [^>]*>/.exec(svg)?.[0];
  if (root === undefined || root.match(SIZE_ATTRIBUTES)?.length !== 2) throw new Error("워드마크 <svg>에 width와 height가 하나씩 있어야 합니다");
  if (svg.split(FIXED_FILL).length !== 2) throw new Error(`워드마크에 ${FIXED_FILL}이 하나 있어야 합니다`);
  const inlineRoot = root.replaceAll(SIZE_ATTRIBUTES, "").replace("<svg ", `<svg role="img" aria-label="${escapeHtml(label)}" `);
  return svg.replace(root, () => inlineRoot).replace(FIXED_FILL, 'fill="currentColor"').trim();
}
