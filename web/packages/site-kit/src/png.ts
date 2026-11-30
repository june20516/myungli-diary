import { Resvg } from "@resvg/resvg-js";

/** SVG를 폭 `width` PNG로(OG, 공유 이미지). */
export function svgToPng(svg: string, width: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng());
}
