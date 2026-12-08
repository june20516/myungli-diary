// 신년 목표 결과마다 링크 미리보기 그림(design 명세 "링크 미리보기 OG" 1200x630, 시안 share.html#og).
// 주 결과(그림, 이름, 한 줄)와 머리 saveHeader, 앱 이름만 담습니다(메모 3절).
// 쪽지는 CSS border-image를 satori가 못 그려서, nineSliceRects로 아홉 조각을 잘라 sharp로 붙인 뒤 글 층을 얹고 기울입니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import satori from "satori";
import sharp, { type OverlayOptions } from "sharp";
import { DESIGN_LOGO_DIR, FONTS, ensureFonts, findD93, svgToPng } from "@myungli/site-kit";
import { DESIGN_SELF_TEST_DIR } from "../config/paths.ts";
import { loadAppName } from "../copy/app-name.ts";
import { nineSliceRects } from "../draw/nine-slice.ts";
import { emojiDataUrl, missingEmoji } from "./emoji.ts";
import { NOTE_SLICE } from "../draw/note.ts";
import { TEST_ID } from "../tests/new-year-resolution/client-data.ts";
import type { ResolutionResult } from "../tests/new-year-resolution/load.ts";
import { OG_HEIGHT, OG_WIDTH, node, pngDataUrl, type Node } from "./render.ts";

const PROPS_DIR = join(DESIGN_SELF_TEST_DIR, TEST_ID, "props");
const propPath = (name: string): string => join(PROPS_DIR, `${name}.webp`);

const COLORS = { paper: "#f8f4ea", ink: "#2b2523", sub: "#6b5f5a", redDeep: "#e5484d", photo: "#fffef9" };
const HAND = "Gaegu";
const BODY = "Gowun Dodum";

/** 이름 쪽지(시안 #og .note): 왼쪽 470, 오른쪽 56, 위 108, 테두리 120, 1도. 글 상자 안쪽 여백은 시안 `.in` 음수 여백을 테두리에서 뺀 값. */
export const OG_NOTE = {
  left: 470,
  top: 108,
  width: OG_WIDTH - 470 - 56,
  border: 120,
  rotate: 1,
  textInset: { top: 120 - 44, right: 120 - 64, bottom: 120 - 6, left: 120 - 70 },
  /** 시안 `.in` min-height 200. */
  minTextHeight: 200,
  nameSize: 70,
  sceneSize: 31,
} as const;

type OgText = Pick<ResolutionResult, "name" | "scene" | "imagePath">;

async function propDataUrl(name: string, width: number): Promise<string> {
  return pngDataUrl(propPath(name), width);
}

/** 그림 원본 크기에서 폭 width일 때 높이. */
async function heightAt(path: string, width: number): Promise<number> {
  const { width: sourceWidth, height: sourceHeight } = await sharp(readFileSync(path)).metadata();
  return (width * sourceHeight) / sourceWidth;
}

/** 테이프 라벨(시안 `border-image: tape 0 64 fill / 0 <cap>px stretch`): 원본 양 끝 64px을 cap 폭 끝 조각으로, 가운데는 늘림. */
async function tapeCaps(name: string): Promise<{ left: string; middle: string; right: string }> {
  const source = readFileSync(propPath(name));
  const { width, height } = await sharp(source).metadata();
  const cut = async (left: number, cutWidth: number): Promise<string> => {
    const png = await sharp(source).extract({ left, top: 0, width: cutWidth, height }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  };
  const edge = 64;
  return { left: await cut(0, edge), middle: await cut(edge, width - 2 * edge), right: await cut(width - edge, edge) };
}

function tapeLabel(caps: { left: string; middle: string; right: string }, text: string): Node {
  const cap = 44;
  const piece = (image: string, style: Record<string, unknown>, children?: unknown): Node =>
    node("div", { display: "flex", backgroundImage: `url(${image})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", ...style }, children);
  return node("div", { position: "absolute", left: 540, top: 26, display: "flex", transform: "rotate(-2deg)" }, [
    piece(caps.left, { width: cap }),
    piece(caps.middle, { padding: `8px ${50 - cap}px 6px`, fontFamily: HAND, fontWeight: 700, fontSize: 34, lineHeight: 1.2, color: COLORS.ink, whiteSpace: "nowrap" }, text),
    piece(caps.right, { width: cap }),
  ]);
}

/** 쪽지 글 상자 폭(시안 `.in` 폭 568). */
const NOTE_TEXT_WIDTH = OG_NOTE.width - OG_NOTE.textInset.left - OG_NOTE.textInset.right;

const nameStyle = { fontFamily: HAND, fontWeight: 700, fontSize: OG_NOTE.nameSize, lineHeight: 1.12 } as const;

/** 이름을 한 줄로 쓸 때의 폭을 재는 그림(검은 띠). satori가 실제로 쓰는 글꼴과 글자 배치로 잽니다. */
function nameMeasureLayer(name: string): Node {
  return node("div", { display: "flex", width: "100%", height: "100%", alignItems: "flex-start" }, node("div", { display: "flex", whiteSpace: "nowrap", background: "#000", ...nameStyle }, name));
}

/** PNG 첫 줄에서 칠해진 마지막 칸까지의 폭. */
async function inkWidth(png: Buffer): Promise<number> {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  let width = 0;
  for (let x = 0; x < info.width; x += 1) if ((data[x * info.channels + info.channels - 1] ?? 0) > 0) width = x + 1;
  return width;
}

/**
 * 쪽지 글 층(쪽지 크기, 투명 바탕). 높이는 satori가 글 줄 수로 정합니다.
 * 이름 밑줄은 시안 `.nm`(inline-block, 밑줄 폭 100% + 12)처럼 이름 상자 폭에 긋습니다: 이름이 줄을 바꾸면 글 상자 폭 전체, 한 줄이면 그 글 폭.
 * satori는 svg 폭을 left/right로 늘리지 않고 viewBox 비율로 정하므로 폭을 숫자로 줍니다.
 * 장면은 글 상자 폭에서 줄을 바꾸도록 폭을 줍니다(flex-start 자식은 폭을 안 주면 한 줄 폭으로 재서 넘칩니다).
 */
function noteTextLayer(result: OgText, nameBoxWidth: number): Node {
  const { textInset, nameSize, sceneSize, minTextHeight } = OG_NOTE;
  const mark = node(
    "svg",
    { position: "absolute", left: -6, bottom: -nameSize * 0.16, width: nameBoxWidth + 12, height: nameSize * 0.32, overflow: "visible" },
    [node("path", {}, undefined, { d: "M3 9 C 50 4, 100 12, 150 7 S 215 5, 237 8", fill: "none", stroke: COLORS.redDeep, strokeWidth: 4, strokeLinecap: "round", vectorEffect: "non-scaling-stroke" })],
    { viewBox: "0 0 240 14", preserveAspectRatio: "none" },
  );
  return node(
    "div",
    { display: "flex", width: "100%", boxSizing: "border-box", wordBreak: "keep-all", padding: `${textInset.top}px ${textInset.right}px ${textInset.bottom}px ${textInset.left}px`, color: COLORS.ink },
    node("div", { display: "flex", flexDirection: "column", alignItems: "flex-start", minHeight: minTextHeight, width: "100%" }, [
      node("div", { position: "relative", display: "flex", textWrap: "balance", ...nameStyle, width: nameBoxWidth }, [result.name, mark]),
      node("div", { display: "block", width: "100%", marginTop: 16, fontFamily: BODY, fontSize: sceneSize, lineHeight: 1.5, lineClamp: 2 }, result.scene),
    ]),
  );
}

export async function renderResolutionOg(result: OgText, saveHeader: string): Promise<Uint8Array<ArrayBuffer>> {
  const appName = loadAppName();
  for (const text of [saveHeader, result.name, result.scene, appName]) {
    if (findD93(text).length > 0) throw new Error(`D93 문자가 든 OG 글: ${text}`);
  }
  const missing = missingEmoji([saveHeader, result.name, result.scene, appName]);
  if (missing.length > 0) throw new Error(`Noto Emoji 표에 없는 이모지(og/emoji.ts에 더하기): ${missing.join(", ")}`);
  const fonts = await ensureFonts([FONTS.gaeguBold, FONTS.gowunDodum]);
  const font = (name: string): Buffer => {
    const data = fonts.get(name);
    if (!data) throw new Error(`글꼴이 없음: ${name}`);
    return data;
  };
  const satoriFonts = [
    { name: HAND, data: font(FONTS.gaeguBold.name), weight: 700 as const, style: "normal" as const },
    { name: BODY, data: font(FONTS.gowunDodum.name), weight: 400 as const, style: "normal" as const },
  ];
  const draw = async (tree: Node, size: { width: number; height?: number }): Promise<Buffer> => {
    const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
      ...size,
      fonts: satoriFonts,
      // 글꼴에 없는 이모지는 Noto Emoji 그림으로. 그 밖의 언어 글꼴은 더하지 않습니다.
      loadAdditionalAsset: async (languageCode, segment) => (languageCode === "emoji" ? emojiDataUrl(segment) : []),
    });
    return Buffer.from(svgToPng(svg, size.width));
  };

  // 폴라로이드 폭 340, 안쪽 14(아래 40), 그림 3:4
  const photoWidth = 340 - 28;
  const photoHeight = (photoWidth * 4) / 3;
  const [picture, coralTape, pencil, star, icon, caps, pencilHeight, starHeight] = await Promise.all([
    pngDataUrl(result.imagePath, photoWidth * 2),
    propDataUrl("tape-coral", 280),
    propDataUrl("pencil", 380),
    propDataUrl("star", 152),
    pngDataUrl(join(DESIGN_LOGO_DIR, "icon-large.png"), 80),
    tapeCaps("tape-yellow"),
    heightAt(propPath("pencil"), 190),
    heightAt(propPath("star"), 76),
  ]);
  const image = (src: string, width: number, height: number, style: Record<string, unknown>): Node => node("img", { position: "absolute", width, height, ...style }, undefined, { src, width, height });

  // 쪽지 아래 층: 사진과 테이프
  const below = node("div", { display: "flex", position: "relative", width: "100%", height: "100%" }, [
    node(
      "div",
      { position: "absolute", left: 64, top: 52, width: 340, padding: "14px 14px 40px", display: "flex", background: COLORS.photo, boxShadow: "0 4px 6px rgba(60, 40, 20, 0.12), 0 28px 48px -16px rgba(60, 40, 20, 0.26)", transform: "rotate(-4deg)" },
      node("img", { width: photoWidth, height: photoHeight, objectFit: "cover", objectPosition: "50% 50%" }, undefined, { src: picture, width: photoWidth, height: photoHeight }),
    ),
    image(coralTape, 140, 40, { left: 150, top: 30, opacity: 0.92, transform: "rotate(-8deg)" }),
  ]);
  // 쪽지 위 층: 별, 연필, 머리 라벨, 출처
  const above = node("div", { display: "flex", position: "relative", width: "100%", height: "100%" }, [
    image(star, 76, starHeight, { left: OG_WIDTH - 44 - 76, top: 82, transform: "rotate(12deg)" }),
    image(pencil, 190, pencilHeight, { left: 150, top: 540, transform: "rotate(-8deg)" }),
    tapeLabel(caps, saveHeader),
    node("div", { position: "absolute", left: 480, bottom: 30, display: "flex", alignItems: "center", gap: 12, fontFamily: BODY, fontSize: 23, color: COLORS.sub }, [
      node("img", { width: 40, height: 40, borderRadius: 9 }, undefined, { src: icon, width: 40, height: 40 }),
      appName,
    ]),
  ]);

  // 이름 상자 폭 = 한 줄 폭과 글 상자 폭 중 작은 값(inline-block의 shrink-to-fit)
  const nameWidth = await inkWidth(await draw(nameMeasureLayer(result.name), { width: OG_WIDTH * 3, height: OG_NOTE.nameSize * 2 }));
  const [belowPng, abovePng, textPng] = await Promise.all([
    draw(below, { width: OG_WIDTH, height: OG_HEIGHT }),
    draw(above, { width: OG_WIDTH, height: OG_HEIGHT }),
    draw(noteTextLayer(result, Math.min(nameWidth, NOTE_TEXT_WIDTH)), { width: OG_NOTE.width }),
  ]);
  const note = await drawNote(textPng);
  const background = await sharp({ create: { width: OG_WIDTH, height: OG_HEIGHT, channels: 4, background: COLORS.paper } })
    .composite([...(await paperTiles()), { input: belowPng }, note, { input: abovePng }])
    .png()
    .toBuffer();
  return new Uint8Array(background);
}

/** 종이 바탕(시안 1024px 반복)을 OG 크기만큼 잘라 붙일 조각들. */
async function paperTiles(): Promise<OverlayOptions[]> {
  const source = readFileSync(propPath("paper"));
  const { width: tileWidth, height: tileHeight } = await sharp(source).metadata();
  const tiles: OverlayOptions[] = [];
  for (let top = 0; top < OG_HEIGHT; top += tileHeight) {
    for (let left = 0; left < OG_WIDTH; left += tileWidth) {
      const width = Math.min(tileWidth, OG_WIDTH - left);
      const height = Math.min(tileHeight, OG_HEIGHT - top);
      tiles.push({ input: await sharp(source).extract({ left: 0, top: 0, width, height }).toBuffer(), left, top });
    }
  }
  return tiles;
}

/** 노랑 쪽지 아홉 조각 위에 글 층을 얹고 1도 기울여, 바탕에 붙일 조각으로. 높이는 글 층 높이를 따릅니다. */
async function drawNote(textPng: Buffer): Promise<OverlayOptions> {
  const { width, height } = await sharp(textPng).metadata();
  const source = readFileSync(propPath("note-yellow"));
  const { width: sourceWidth, height: sourceHeight } = await sharp(source).metadata();
  const pieces = await Promise.all(
    nineSliceRects({ w: sourceWidth, h: sourceHeight }, NOTE_SLICE, { x: 0, y: 0, w: width, h: height }, OG_NOTE.border).map(async (rect) => {
      const left = Math.round(rect.dx);
      const top = Math.round(rect.dy);
      const piece = await sharp(source)
        .extract({ left: rect.sx, top: rect.sy, width: rect.sw, height: rect.sh })
        .resize({ width: Math.round(rect.dx + rect.dw) - left, height: Math.round(rect.dy + rect.dh) - top, fit: "fill" })
        .png()
        .toBuffer();
      return { input: piece, left, top };
    }),
  );
  const flat = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([...pieces, { input: textPng }])
    .png()
    .toBuffer();
  const tilted = sharp(flat).rotate(OG_NOTE.rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const { data, info } = await tilted.png().toBuffer({ resolveWithObject: true });
  // CSS rotate는 가운데를 축으로 돌므로 커진 만큼 반씩 왼쪽 위로 옮깁니다.
  return { input: data, left: Math.round(OG_NOTE.left - (info.width - width) / 2), top: Math.round(OG_NOTE.top - (info.height - height) / 2) };
}
