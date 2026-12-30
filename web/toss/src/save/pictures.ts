// 양과 스티커, 그 바탕(막이나 띠의 색)을 한 장으로 굽습니다. 파일과 공유 그림이 함께 씁니다.
import { PAPER, type Box, type Film, type PlacedSticker, type Shape } from "./shapes.ts";

type PictureShape = Extract<Shape, { kind: "picture" }>;
/** 바로 그릴 수 있는 도형. 그림은 이미 구워져 있습니다. */
export type Drawable = Exclude<Shape, PictureShape> | ({ readonly kind: "image"; readonly canvas: HTMLCanvasElement } & Box);

const SCALE = 3;
/** story.css의 소품 그림자. 양의 그림자는 그림 파일에 들어 있습니다. */
const SHADOW = { color: "rgb(42 18 64 / .3)", y: 4, blur: 4 } as const;

const loading = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const known = loading.get(src);
  if (known !== undefined) return known;
  const image = new Image();
  image.src = src;
  const loaded = image.decode().then(() => image);
  loading.set(src, loaded);
  // 받지 못한 그림은 다음에 다시 받습니다.
  loaded.catch(() => { loading.delete(src); });
  return loaded;
}

/** CSS의 background-size와 background-position처럼 놓습니다. */
function drawFilm(context: CanvasRenderingContext2D, image: HTMLImageElement, { size, at: [x, y] }: Film, area: Box): void {
  const scale = size === "cover" ? Math.max(area.width / image.width, area.height / image.height) : (area.width * size.widthRatio) / image.width;
  const [width, height] = [image.width * scale, image.height * scale];
  context.drawImage(image, area.x + (area.width - width) * x, area.y + (area.height - height) * y, width, height);
}

/** 소품은 정사각형 칸의 가운데에, 양은 폭에 맞춰 놓습니다. */
function drawSticker(context: CanvasRenderingContext2D, image: HTMLImageElement, { x, y, width, turn, isProp }: PlacedSticker): void {
  const boxHeight = isProp ? width : (width * image.height) / image.width;
  const scale = Math.min(width / image.width, boxHeight / image.height);
  context.save();
  context.translate(x + width / 2, y + boxHeight / 2);
  context.rotate((turn * Math.PI) / 180);
  if (isProp) Object.assign(context, { shadowColor: SHADOW.color, shadowOffsetY: SHADOW.y * SCALE, shadowBlur: SHADOW.blur * SCALE });
  context.drawImage(image, (-image.width * scale) / 2, (-image.height * scale) / 2, image.width * scale, image.height * scale);
  context.restore();
}

/** 바탕의 가장자리를 픽셀에 맞춰 바깥으로 늘립니다. 반만 칠한 줄이 남으면 막 밑의 색이 비쳐 어두운 선이 됩니다. */
function onWholePixels(area: Box, from: Pick<Box, "x" | "y">): Box {
  const left = Math.floor((area.x - from.x) * SCALE) / SCALE + from.x;
  const top = Math.floor((area.y - from.y) * SCALE) / SCALE + from.y;
  const right = Math.ceil((area.x + area.width - from.x) * SCALE) / SCALE + from.x;
  const bottom = Math.ceil((area.y + area.height - from.y) * SCALE) / SCALE + from.y;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

async function bake({ x, y, width, height, ground, fill, film, stickers }: PictureShape): Promise<Drawable> {
  const [filmImage, images] = await Promise.all([film === null ? null : loadImage(film.src), Promise.all(stickers.map(({ src }) => loadImage(src)))]);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("canvas를 쓸 수 없음");
  // 투명한 칸이 남으면 파일(JPEG)에서 검은 선이 됩니다.
  context.fillStyle = PAPER;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(SCALE, SCALE);
  context.translate(-x, -y);
  context.save();
  context.beginPath();
  const painted = onWholePixels(ground, { x, y });
  context.rect(painted.x, painted.y, painted.width, painted.height);
  context.clip();
  context.fillStyle = fill;
  context.fillRect(painted.x, painted.y, painted.width, painted.height);
  if (film !== null && filmImage !== null) drawFilm(context, filmImage, film, painted);
  context.restore();
  stickers.forEach((sticker, index) => {
    const image = images[index];
    if (image !== undefined) drawSticker(context, image, sticker);
  });
  return { kind: "image", canvas, x, y, width: canvas.width / SCALE, height: canvas.height / SCALE };
}

export function bakePictures(shapes: readonly Shape[]): Promise<readonly Drawable[]> {
  return Promise.all(shapes.map((shape) => (shape.kind === "picture" ? bake(shape) : shape)));
}
