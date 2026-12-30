// 공유할 그림: 360×450을 세 배로 그린 PNG. 멈춘 막 위에 양과 받은 스티커, 글이 놓입니다. 이름과 사주는 넣지 않습니다.
import { pictureOf } from "@design/web/toss/story/picture.js";
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { plain } from "../report/words.ts";
import { imageUrl, sheepUrl } from "../stickers/images.ts";
import { receivedProps } from "../stickers/props.ts";
import { drawCanvas } from "./canvas.ts";
import { shapesOf, type Box } from "./shapes.ts";
import { onStage } from "./stage.ts";

const AREA = { x: 0, y: 0, width: 360, height: 450 } as const;
const SCALE = 3;
/** story.css의 소품 그림자. 양의 그림자는 그림 파일에 들어 있습니다. */
const SHADOW = { color: "rgb(42 18 64 / .3)", y: 4, blur: 4 } as const;

function Picture({ report: { theme, rarity } }: { readonly report: NewYearReport }) {
  return (
    <div className="picture">
      <div className="sheep-stage"><div className="stickers" /></div>
      <p className="hero">{plain(theme.title)}</p>
      {rarity !== undefined && <p className="subtitle">{rarityCount(rarity, "toss-save.image.count")}</p>}
      <p className="note">{t("toss-save.image.source")}</p>
    </div>
  );
}

/** 글의 도형과, 스티커가 놓일 정사각형 */
function readPicture(stage: HTMLElement): { readonly words: ReturnType<typeof shapesOf>; readonly square: Box } {
  const picture = stage.querySelector(".picture");
  const stickers = stage.querySelector(".stickers");
  if (picture === null || stickers === null) throw new Error("그림의 자리를 찾지 못함");
  const origin = picture.getBoundingClientRect();
  const { left, top, width, height } = stickers.getBoundingClientRect();
  return { words: shapesOf(picture).filter(({ kind }) => kind === "text"), square: { x: left - origin.left, y: top - origin.top, width, height } };
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** CSS의 "center bottom / cover"처럼 화면을 다 덮습니다. */
function drawFilm(context: CanvasRenderingContext2D, film: HTMLImageElement): void {
  const scale = Math.max(AREA.width / film.width, AREA.height / film.height);
  const [width, height] = [film.width * scale, film.height * scale];
  context.drawImage(film, (AREA.width - width) / 2, AREA.height - height, width, height);
}

interface PlacedImage { readonly image: HTMLImageElement; readonly sticker: Sticker }

/** 소품은 정사각형 칸의 가운데에, 양은 폭에 맞춰 놓습니다. */
function drawSticker(context: CanvasRenderingContext2D, { image, sticker }: PlacedImage, square: Box): void {
  const width = (sticker.width / 100) * square.width;
  const boxHeight = "prop" in sticker ? width : (width * image.height) / image.width;
  const scale = Math.min(width / image.width, boxHeight / image.height);
  context.save();
  context.translate(square.x + (sticker.x / 100) * square.width + width / 2, square.y + (sticker.y / 100) * square.height + boxHeight / 2);
  context.rotate((sticker.turn * Math.PI) / 180);
  if ("prop" in sticker) Object.assign(context, { shadowColor: SHADOW.color, shadowOffsetY: SHADOW.y * SCALE, shadowBlur: SHADOW.blur * SCALE });
  context.drawImage(image, (-image.width * scale) / 2, (-image.height * scale) / 2, image.width * scale, image.height * scale);
  context.restore();
}

function placedImages(report: NewYearReport): Promise<readonly PlacedImage[]> {
  const stickers = pictureOf({ kind: "share", props: receivedProps(report) });
  return Promise.all(stickers.flatMap((sticker) => {
    const url = "sheep" in sticker ? sheepUrl(sticker.sheep) : "prop" in sticker ? imageUrl(sticker.prop) : null;
    return url === null ? [] : [loadImage(url).then((image) => ({ image, sticker }))];
  }));
}

export async function sharePicture(report: NewYearReport): Promise<Blob> {
  const [film, images, { words, square }] = await Promise.all([loadImage(imageUrl("film")), placedImages(report), onStage(<Picture report={report} />, readPicture)]);
  const canvas = drawCanvas(words, AREA, SCALE, (context) => {
    drawFilm(context, film);
    for (const placed of images) drawSticker(context, placed, square);
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => { if (blob === null) reject(new Error("그림을 만들지 못함")); else resolve(blob); }, "image/png");
  });
}
