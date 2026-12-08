// 신년 목표 "이미지로 저장"(design 신년 목표 명세 "이미지 저장" 1080x1920, 시안 share.html#save).
// 주 결과(그림, 이름, 한 줄)와 머리 saveHeader, 출처 imageSource만 담습니다. 추천 목표 두 칸, 같이 하기, 사주, 생년월일은 넣지 않습니다(메모 3절).
// 글꼴과 그림, 소품을 다 불러온 뒤 canvas로 그립니다. 쪽지는 OG와 같은 9칸 나눔(nineSliceRects)입니다.
// 이모지(원고의 🔥 등)는 화면처럼 기기 이모지 글꼴에 맡깁니다(canvas 글자 대체).
import { nineSliceRects } from "../../draw/nine-slice.ts";
import { NOTE_SLICE } from "../../draw/note.ts";
import { wrapText } from "../save-image.ts";

export const RESOLUTION_SAVE_WIDTH = 1080;
export const RESOLUTION_SAVE_HEIGHT = 1920;

/** 저장 그림이 쓰는 소품(design props). 앱 아이콘은 사이트 아이콘. */
export const SAVE_PROPS = ["paper", "note-yellow", "tape-yellow", "tape-mint", "star", "pencil", "icon"] as const;
export type SavePropName = (typeof SAVE_PROPS)[number];

export interface SaveResult {
  readonly name: string;
  readonly scene: string;
  /** 결과 그림 주소. */
  readonly image: string;
}

export interface SaveUi {
  readonly saveHeader: string;
  readonly imageSource: string;
}

/** 그리는 데 쓰는 canvas 2D 기능만(단위 테스트가 기록용 가짜로 바꿔 끼웁니다). */
export interface SaveContext<I> {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineCap: CanvasLineCap;
  globalAlpha: number;
  globalCompositeOperation: GlobalCompositeOperation;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetY: number;
  textBaseline: CanvasTextBaseline;
  textAlign: CanvasTextAlign;
  font: string;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  fillRect(x: number, y: number, width: number, height: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number): void;
  stroke(): void;
  roundRect(x: number, y: number, width: number, height: number, radius: number): void;
  clip(): void;
  drawImage(image: I, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { readonly width: number };
}

export interface SaveImage<I> {
  readonly source: I;
  readonly width: number;
  readonly height: number;
}

export interface SaveEnv<I> {
  /** [CSS font, 그 글꼴로 그릴 글] 마다 글꼴을 다 받을 때까지 기다립니다. */
  loadFonts(specs: readonly (readonly [font: string, text: string])[]): Promise<void>;
  loadImage(src: string): Promise<SaveImage<I>>;
  createCanvas(width: number, height: number): { readonly context: SaveContext<I>; toBlob(): Promise<Blob> };
}

const COLORS = { paper: "#f8f4ea", ink: "#2b2523", sub: "#6b5f5a", redDeep: "#e5484d", photo: "#fffef9" };
const HAND = '"Gaegu"';
const BODY = '"Gowun Dodum"';
const FONTS = {
  header: `700 56px ${HAND}`,
  name: `700 88px ${HAND}`,
  scene: `40px ${BODY}`,
  source: `34px ${BODY}`,
} as const;

/** 시안 share.html #save 수치. */
const LAYOUT = {
  paperTile: 1024,
  header: { top: 96, size: 56, lineHeight: 1.2, padding: { top: 14, x: 80, bottom: 10 }, cap: 70, border: 3, rotate: -2 },
  photo: { left: 160, top: 250, width: 760, inset: 28, bottom: 76, rotate: -2 },
  tapes: [
    { prop: "tape-yellow", left: 96, top: 262, width: 230, height: 66, rotate: -38 },
    { prop: "tape-mint", left: 760, top: 234, width: 230, height: 66, rotate: 30 },
  ],
  note: {
    left: 120,
    top: 1190,
    width: RESOLUTION_SAVE_WIDTH - 120 - 110,
    border: 150,
    rotate: 1.2,
    /** 시안 `.in` 음수 여백(위, 오른쪽, 아래, 왼쪽)과 min-height. */
    inset: { top: 52, right: 78, bottom: 8, left: 86 },
    minTextHeight: 220,
    nameSize: 88,
    nameLineHeight: 1.12,
    sceneSize: 40,
    sceneLineHeight: 1.5,
    sceneGap: 22,
  },
  star: { left: RESOLUTION_SAVE_WIDTH - 60 - 110, top: 1150, width: 110, rotate: 12 },
  pencil: { left: 40, top: 1690, width: 280, rotate: -14 },
  source: { bottom: 72, icon: 64, gap: 20 },
} as const;

/** 이름 밑줄(시안과 같은 SVG 길, viewBox 240x14). S의 첫 조절점은 앞 곡선 둘째 조절점의 반사(200, 2). */
const UNDERLINE: readonly (readonly [number, number, number, number, number, number])[] = [
  [50, 4, 100, 12, 150, 7],
  [200, 2, 215, 5, 237, 8],
];

const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * 글을 maxLines줄 안에서 줄 폭이 고르게 나눕니다(CSS text-wrap: balance 흉내). 한 줄에 들어가면 한 줄.
 * 두 줄이면 띄어쓰기 자리 중 긴 줄이 가장 짧은 곳에서 나누고, 띄어쓰기로 나눌 수 없으면 앞에서 채운 줄 그대로.
 */
export function balancedLines(measure: (text: string) => number, text: string, maxWidth: number, maxLines: number): string[] {
  const greedy = wrapText(measure, text, maxWidth, maxLines);
  if (greedy.length !== 2) return greedy;
  const words = text.split(/\s+/).filter(Boolean);
  let best: string[] | null = null;
  let bestWidth = Infinity;
  for (let split = 1; split < words.length; split++) {
    const lines = [words.slice(0, split).join(" "), words.slice(split).join(" ")];
    const widest = Math.max(...lines.map(measure));
    if (widest <= maxWidth && widest < bestWidth) {
      best = lines;
      bestWidth = widest;
    }
  }
  return best ?? greedy;
}

/** (cx, cy)를 축으로 degrees만큼 돌린 좌표계에서 draw를 부릅니다. draw의 원점은 (left, top). */
function rotated<I>(context: SaveContext<I>, box: { left: number; top: number; width: number; height: number }, degrees: number, draw: () => void): void {
  context.save();
  context.translate(box.left + box.width / 2, box.top + box.height / 2);
  context.rotate(radians(degrees));
  context.translate(-box.width / 2, -box.height / 2);
  draw();
  context.restore();
}

function drawWhole<I>(context: SaveContext<I>, image: SaveImage<I>, x: number, y: number, width: number, height: number): void {
  context.drawImage(image.source, 0, 0, image.width, image.height, x, y, width, height);
}

/** 그림을 cover로 채웁니다(가운데 맞춤, 시안 object-position 50% 50%). */
function drawCover<I>(context: SaveContext<I>, image: SaveImage<I>, x: number, y: number, width: number, height: number): void {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  context.drawImage(image.source, (image.width - sourceWidth) / 2, (image.height - sourceHeight) / 2, sourceWidth, sourceHeight, x, y, width, height);
}

function propShadow<I>(context: SaveContext<I>): void {
  context.shadowColor = "rgb(40 30 20 / 0.25)";
  context.shadowBlur = 3;
  context.shadowOffsetY = 3;
}

function noShadow<I>(context: SaveContext<I>): void {
  context.shadowColor = "transparent";
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
}

type Images<I> = Readonly<Record<SavePropName | "photo", SaveImage<I>>>;

function drawPaper<I>(context: SaveContext<I>, paper: SaveImage<I>): void {
  context.fillStyle = COLORS.paper;
  context.fillRect(0, 0, RESOLUTION_SAVE_WIDTH, RESOLUTION_SAVE_HEIGHT);
  const tile = LAYOUT.paperTile;
  for (let y = 0; y < RESOLUTION_SAVE_HEIGHT; y += tile) {
    for (let x = 0; x < RESOLUTION_SAVE_WIDTH; x += tile) drawWhole(context, paper, x, y, tile, tile);
  }
}

/** 노란 테이프 라벨(시안 `border-image: tape 0 64 fill / 0 70px stretch`): 원본 양 끝 64px을 70px 끝 조각으로, 가운데는 늘림. */
function drawHeader<I>(context: SaveContext<I>, tape: SaveImage<I>, text: string): void {
  const { top, size, lineHeight, padding, cap, border, rotate } = LAYOUT.header;
  context.font = FONTS.header;
  const width = context.measureText(text).width + padding.x * 2 + border * 2;
  const height = size * lineHeight + padding.top + padding.bottom + border * 2;
  const left = (RESOLUTION_SAVE_WIDTH - width) / 2;
  const edge = 64;
  rotated(context, { left, top, width, height }, rotate, () => {
    context.drawImage(tape.source, 0, 0, edge, tape.height, 0, 0, cap, height);
    context.drawImage(tape.source, edge, 0, tape.width - 2 * edge, tape.height, cap, 0, width - 2 * cap, height);
    context.drawImage(tape.source, tape.width - edge, 0, edge, tape.height, width - cap, 0, cap, height);
    context.fillStyle = COLORS.ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, width / 2, border + padding.top + (size * lineHeight) / 2);
  });
}

function drawPhoto<I>(context: SaveContext<I>, photo: SaveImage<I>): void {
  const { left, top, width, inset, bottom, rotate } = LAYOUT.photo;
  const imageWidth = width - inset * 2;
  const imageHeight = (imageWidth * 4) / 3;
  const height = inset + imageHeight + bottom;
  rotated(context, { left, top, width, height }, rotate, () => {
    context.fillStyle = COLORS.photo;
    // 시안 그림자 둘: 0 28px 48px -16px(.26)는 16px 줄인 사각형의 그림자로, 0 4px 6px(.12)는 그대로
    const spread = 16;
    context.shadowColor = "rgb(60 40 20 / 0.26)";
    context.shadowBlur = 48;
    context.shadowOffsetY = 28;
    context.fillRect(spread, spread, width - spread * 2, height - spread * 2);
    context.shadowColor = "rgb(60 40 20 / 0.12)";
    context.shadowBlur = 6;
    context.shadowOffsetY = 4;
    context.fillRect(0, 0, width, height);
    noShadow(context);
    drawCover(context, photo, inset, inset, imageWidth, imageHeight);
  });
}

function drawTapes<I>(context: SaveContext<I>, images: Images<I>): void {
  for (const tape of LAYOUT.tapes) {
    rotated(context, tape, tape.rotate, () => {
      context.globalAlpha = 0.92;
      context.globalCompositeOperation = "multiply";
      drawWhole(context, images[tape.prop], 0, 0, tape.width, tape.height);
    });
  }
}

function drawUnderline<I>(context: SaveContext<I>, x: number, y: number, width: number, height: number): void {
  const point = (px: number, py: number): [number, number] => [x + (px * width) / 240, y + (py * height) / 14];
  context.strokeStyle = COLORS.redDeep;
  context.lineWidth = 4;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(...point(3, 9));
  for (const [x1, y1, x2, y2, x3, y3] of UNDERLINE) context.bezierCurveTo(...point(x1, y1), ...point(x2, y2), ...point(x3, y3));
  context.stroke();
}

/** 이름 쪽지(노랑 9칸, 테두리 150): 이름 손글씨 두 줄까지와 마커 밑줄, 한 줄 본문 두 줄까지. 높이는 글 줄 수로 정합니다. */
function drawNameNote<I>(context: SaveContext<I>, note: SaveImage<I>, result: SaveResult): void {
  const { left, top, width, border, rotate, inset, minTextHeight, nameSize, nameLineHeight, sceneSize, sceneLineHeight, sceneGap } = LAYOUT.note;
  const textLeft = border - inset.left;
  const textTop = border - inset.top;
  const textWidth = width - border * 2 + inset.left + inset.right;
  context.font = FONTS.name;
  // 원고는 두 줄 안(design 실측)이지만, 기기 글꼴이 달라 넘쳐도 이름을 자르지 않게 세 줄까지 둡니다(쪽지가 늘어남).
  const nameLines = balancedLines((text) => context.measureText(text).width, result.name, textWidth, 3);
  // 이름 상자는 inline-block이라 한 줄이면 그 글 폭, 줄을 바꾸면 글 상자 폭(시안 `.nm`)
  const nameBoxWidth = nameLines.length > 1 ? textWidth : context.measureText(result.name).width;
  context.font = FONTS.scene;
  const sceneLines = wrapText((text) => context.measureText(text).width, result.scene, textWidth, 2);
  const nameLine = nameSize * nameLineHeight;
  const sceneLine = sceneSize * sceneLineHeight;
  const textHeight = Math.max(minTextHeight, nameLines.length * nameLine + sceneGap + sceneLines.length * sceneLine);
  const height = border * 2 + textHeight - inset.top - inset.bottom;

  rotated(context, { left, top, width, height }, rotate, () => {
    for (const piece of nineSliceRects({ w: note.width, h: note.height }, NOTE_SLICE, { x: 0, y: 0, w: width, h: height }, border)) {
      context.drawImage(note.source, piece.sx, piece.sy, piece.sw, piece.sh, piece.dx, piece.dy, piece.dw, piece.dh);
    }
    context.fillStyle = COLORS.ink;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.font = FONTS.name;
    nameLines.forEach((line, index) => context.fillText(line, textLeft, textTop + index * nameLine + nameLine / 2));
    const nameBottom = textTop + nameLines.length * nameLine;
    const markHeight = nameSize * 0.32;
    drawUnderline(context, textLeft - 6, nameBottom + nameSize * 0.16 - markHeight, nameBoxWidth + 12, markHeight);
    context.font = FONTS.scene;
    const sceneTop = nameBottom + sceneGap;
    sceneLines.forEach((line, index) => context.fillText(line, textLeft, sceneTop + index * sceneLine + sceneLine / 2));
  });
}

function drawProp<I>(context: SaveContext<I>, image: SaveImage<I>, place: { left: number; top: number; width: number; rotate: number }): void {
  const height = (place.width * image.height) / image.width;
  rotated(context, { left: place.left, top: place.top, width: place.width, height }, place.rotate, () => {
    propShadow(context);
    drawWhole(context, image, 0, 0, place.width, height);
  });
}

/** 아래 가운데 출처: 앱 아이콘 64(모서리 22%)와 imageSource 한 줄. */
function drawSource<I>(context: SaveContext<I>, icon: SaveImage<I>, text: string): void {
  const { bottom, icon: size, gap } = LAYOUT.source;
  context.font = FONTS.source;
  const width = size + gap + context.measureText(text).width;
  const left = (RESOLUTION_SAVE_WIDTH - width) / 2;
  const top = RESOLUTION_SAVE_HEIGHT - bottom - size;
  context.save();
  context.beginPath();
  context.roundRect(left, top, size, size, size * 0.22);
  context.clip();
  drawWhole(context, icon, left, top, size, size);
  context.restore();
  context.fillStyle = COLORS.sub;
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(text, left + size + gap, top + size / 2);
}

export async function drawResolutionSaveImage<I>(result: SaveResult, ui: SaveUi, props: Readonly<Record<SavePropName, string>>, env: SaveEnv<I>): Promise<Blob> {
  await env.loadFonts([
    [FONTS.header, ui.saveHeader],
    [FONTS.name, result.name],
    [FONTS.scene, result.scene],
    [FONTS.source, ui.imageSource],
  ]);
  const loaded = await Promise.all([env.loadImage(result.image), ...SAVE_PROPS.map((name) => env.loadImage(props[name]))]);
  const [photo, ...propImages] = loaded;
  if (!photo) throw new Error("결과 그림을 불러오지 못함");
  const images = Object.fromEntries([["photo", photo], ...SAVE_PROPS.map((name, index) => [name, propImages[index]])]) as Images<I>;

  const { context, toBlob } = env.createCanvas(RESOLUTION_SAVE_WIDTH, RESOLUTION_SAVE_HEIGHT);
  drawPaper(context, images.paper);
  drawHeader(context, images["tape-yellow"], ui.saveHeader);
  drawPhoto(context, images.photo);
  drawTapes(context, images);
  drawNameNote(context, images["note-yellow"], result);
  drawProp(context, images.star, LAYOUT.star);
  drawProp(context, images.pencil, LAYOUT.pencil);
  drawSource(context, images.icon, ui.imageSource);
  return toBlob();
}

/** 브라우저: document.fonts와 Image, canvas. */
export function browserSaveEnv(): SaveEnv<HTMLImageElement> {
  return {
    async loadFonts(specs) {
      await Promise.all(specs.map(([font, text]) => document.fonts.load(font, text)));
    },
    loadImage: (src) =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve({ source: image, width: image.naturalWidth, height: image.naturalHeight });
        image.onerror = () => reject(new Error(`그림을 불러오지 못함: ${src}`));
        image.src = src;
      }),
    createCanvas(width, height) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("canvas를 쓸 수 없음");
      return {
        context,
        toBlob: () => new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG를 만들지 못함"))), "image/png")),
      };
    },
  };
}
