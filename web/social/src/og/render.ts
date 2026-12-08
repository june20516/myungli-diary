// 결과마다 링크 미리보기 그림(design 명세 "링크 미리보기 OG" 1200x630). 결과 그림, 대분류, 이름, 한 줄만 담습니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import satori from "satori";
import sharp from "sharp";
import { DESIGN_LOGO_DIR, FONTS, ensureFonts, findD93, svgToPng } from "@myungli/site-kit";
import { loadTheme, readTokenFiles } from "@myungli/tokens";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface OgResult {
  readonly groupName: string;
  readonly name: string;
  readonly scene: string;
  /** 결과 그림 파일(webp). */
  readonly imagePath: string;
  /** 아래 출처 글. */
  readonly source: string;
}

function tokenHex(name: string): string {
  const token = loadTheme(readTokenFiles().files, "light", "ko").find((candidate) => candidate.path.join(".") === name);
  const value = token?.value;
  const hex = typeof value === "object" && value !== null && "hex" in value ? value.hex : undefined;
  if (typeof hex !== "string") throw new Error(`색 토큰을 찾지 못함: ${name}`);
  return hex;
}

/** 그림 파일을 폭 width PNG data URL로(satori 입력). */
export async function pngDataUrl(path: string, width: number): Promise<string> {
  const png = await sharp(readFileSync(path)).resize({ width }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

export type Node = { type: string; key: string | null; props: Record<string, unknown> };
export const node = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  key: null,
  props: { style, ...(children === undefined ? {} : { children }), ...extra },
});

export async function renderResultOg(result: OgResult): Promise<Uint8Array<ArrayBuffer>> {
  for (const text of [result.groupName, result.name, result.scene, result.source]) {
    if (findD93(text).length > 0) throw new Error(`D93 문자가 든 OG 글: ${text}`);
  }
  const fonts = await ensureFonts([FONTS.semiBold, FONTS.gowunDodum]);
  const font = (name: string): Buffer => {
    const data = fonts.get(name);
    if (!data) throw new Error(`글꼴이 없음: ${name}`);
    return data;
  };
  const colors = {
    rule: tokenHex("color.neutral.200"),
    margin: tokenHex("color.coral.300"),
    text: tokenHex("color.neutral.900"),
    group: tokenHex("color.coral.600"),
    source: tokenHex("color.sage.700"),
  };
  const [picture, icon] = await Promise.all([pngDataUrl(result.imagePath, 660), pngDataUrl(join(DESIGN_LOGO_DIR, "icon-large.png"), 80)]);

  // 폴라로이드 폭 330, 안쪽 14(아래 46), 그림 4:5
  const photoWidth = 330 - 28;
  const tree = node(
    "div",
    {
      width: "100%",
      height: "100%",
      display: "flex",
      position: "relative",
      background: "#fff",
      backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 54px, ${colors.rule} 54px, ${colors.rule} 56px)`,
    },
    [
      node("div", { position: "absolute", left: 470, top: 0, width: 2, height: OG_HEIGHT, background: colors.margin }),
      node(
        "div",
        { position: "absolute", left: 70, top: 46, width: 330, padding: "14px 14px 46px", background: "#fff", boxShadow: "0 8px 24px rgba(43, 43, 42, 0.16)", transform: "rotate(-4deg)", display: "flex" },
        node("img", { width: photoWidth, height: (photoWidth * 5) / 4, objectFit: "cover", objectPosition: "50% 30%" }, undefined, { src: picture, width: photoWidth, height: (photoWidth * 5) / 4 }),
      ),
      node("div", { position: "absolute", left: 170, top: 28, width: 120, height: 34, background: "rgba(184, 206, 188, 0.72)", transform: "rotate(-8deg)" }),
      node("div", { position: "absolute", left: 520, right: 72, top: 112, display: "flex", flexDirection: "column", color: colors.text }, [
        node("div", { fontFamily: "Pretendard", fontWeight: 600, fontSize: 26, lineHeight: "56px", color: colors.group }, result.groupName),
        node("div", { fontFamily: "Gowun Dodum", fontSize: 96, lineHeight: "112px" }, result.name),
        node("div", { fontFamily: "Gowun Dodum", fontSize: 34, lineHeight: "56px", wordBreak: "keep-all", lineClamp: 2, display: "block" }, result.scene),
      ]),
      node("div", { position: "absolute", left: 520, bottom: 44, display: "flex", alignItems: "center", gap: 14 }, [
        node("img", { width: 40, height: 40, borderRadius: 9 }, undefined, { src: icon, width: 40, height: 40 }),
        node("div", { fontFamily: "Pretendard", fontWeight: 600, fontSize: 24, color: colors.source }, result.source),
      ]),
    ],
  );
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: [
      { name: "Pretendard", data: font(FONTS.semiBold.name), weight: 600, style: "normal" },
      { name: "Gowun Dodum", data: font(FONTS.gowunDodum.name), weight: 400, style: "normal" },
    ],
  });
  return svgToPng(svg, OG_WIDTH);
}
