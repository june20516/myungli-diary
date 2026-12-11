// "이 장 이미지로 저장"(design 명세 "이미지 저장" 1080x1920). 결과 그림, 대분류, 이름, 한 줄, 출처만 담고 사주와 생년월일은 넣지 않습니다.
// 글꼴과 그림을 다 불러온 뒤 브라우저 canvas로 그립니다. 종이, 출처, 그림 채우기는 친구와 나 그림(save-pair-image.ts)과 함께 씁니다.
import { wrapText } from "./canvas-text.ts";

export const SAVE_WIDTH = 1080;
export const SAVE_HEIGHT = 1920;

export interface SaveImageContent {
  readonly header: string;
  readonly groupName: string;
  readonly name: string;
  readonly scene: string;
  readonly source: string;
}

/** 그림에 들어가는 글 전부(사주, 생년월일이 없음을 테스트로 확인). */
export function saveImageTexts(content: SaveImageContent): string[] {
  return [content.header, content.groupName, content.name, content.scene, content.source];
}

const COLORS = {
  rule: "--color-neutral-200",
  margin: "--color-coral-300",
  text: "--color-neutral-900",
  group: "--color-coral-600",
  source: "--color-sage-700",
} as const;

export const SENTENCE = '"Gowun Dodum"';
export const UI = "Pretendard";
/** 폴라로이드 테이프 색(결과 저장 그림과 친구와 나 그림이 같음). */
export const TAPE_COLOR = "rgb(184 206 188 / 0.72)";

/** 디자인 토큰 값(이 페이지는 라이트 고정). */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#000";
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`그림을 불러오지 못함: ${src}`));
    image.src = src;
  });
}

/** 그림을 cover로 채웁니다(위치는 가로 50%, 세로 positionY). */
export function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number, positionY: number): void {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) * 0.5;
  const sourceY = (image.naturalHeight - sourceHeight) * positionY;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

/** 1080x1920 캔버스와 종이(흰 바탕, 72px 줄, 왼쪽 92px 여백선). */
export function createPaper(): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = SAVE_WIDTH;
  canvas.height = SAVE_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas를 쓸 수 없음");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, SAVE_WIDTH, SAVE_HEIGHT);
  context.fillStyle = token(COLORS.rule);
  for (let y = 72; y < SAVE_HEIGHT; y += 72) context.fillRect(0, y - 2, SAVE_WIDTH, 2);
  context.fillStyle = token(COLORS.margin);
  context.fillRect(92, 0, 2, SAVE_HEIGHT);
  return { canvas, context };
}

/** 머리 글 자리(왼쪽 132, 위 120, 고운돋움 52px). */
export const HEADER = { x: 132, y: 120, size: 52 } as const;

/** 출처: 왼쪽 132, 아래 96, 앱 아이콘 64(모서리 22%)와 글(Pretendard 600 36px `--color-sage-700`). */
export function drawSource(context: CanvasRenderingContext2D, icon: HTMLImageElement, text: string): void {
  const iconSize = 64;
  const iconY = SAVE_HEIGHT - 96 - iconSize;
  context.save();
  context.beginPath();
  context.roundRect(132, iconY, iconSize, iconSize, iconSize * 0.22);
  context.closePath();
  context.clip();
  context.drawImage(icon, 132, iconY, iconSize, iconSize);
  context.restore();
  context.fillStyle = token(COLORS.source);
  context.font = `600 36px ${UI}`;
  context.textBaseline = "middle";
  context.textAlign = "left";
  context.fillText(text, 132 + iconSize + 20, iconY + iconSize / 2);
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG를 만들지 못함"))), "image/png"));
}

export async function drawSaveImage(content: SaveImageContent, imageSrc: string, iconSrc: string): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`52px ${SENTENCE}`, content.header),
    document.fonts.load(`104px ${SENTENCE}`, content.name),
    document.fonts.load(`44px ${SENTENCE}`, content.scene),
    document.fonts.load(`600 32px ${UI}`, content.groupName),
    document.fonts.load(`600 36px ${UI}`, content.source),
  ]);
  const [image, icon] = await Promise.all([loadImage(imageSrc), loadImage(iconSrc)]);

  const { canvas, context } = createPaper();

  context.fillStyle = token(COLORS.text);
  context.textBaseline = "top";
  context.font = `${HEADER.size}px ${SENTENCE}`;
  context.fillText(content.header, HEADER.x, HEADER.y);

  // 폴라로이드: 왼쪽 120, 위 260, 폭 860, 안쪽 30(아래 0), 그림 3:4, 글 안쪽 32, 10, 52
  const polaroidX = 120;
  const polaroidY = 260;
  const polaroidWidth = 860;
  const inset = 30;
  const imageWidth = polaroidWidth - inset * 2;
  const imageHeight = (imageWidth * 4) / 3;
  context.font = `44px ${SENTENCE}`;
  const textWidth = polaroidWidth - 20;
  const sceneLines = wrapText((text) => context.measureText(text).width, content.scene, textWidth - 20, 2);
  const captionHeight = 32 + 32 * 1.5 + 8 + 104 * 1.15 + 12 + sceneLines.length * 44 * 1.5 + 52;
  const polaroidHeight = inset + imageHeight + captionHeight;

  context.save();
  context.translate(polaroidX + polaroidWidth / 2, polaroidY + polaroidHeight / 2);
  context.rotate((-1.5 * Math.PI) / 180);
  context.translate(-polaroidWidth / 2, -polaroidHeight / 2);
  context.shadowColor = "rgb(43 43 42 / 0.16)";
  context.shadowBlur = 32;
  context.shadowOffsetY = 8;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, polaroidWidth, polaroidHeight);
  context.shadowColor = "transparent";
  drawCover(context, image, inset, inset, imageWidth, imageHeight, 0.35);

  let y = inset + imageHeight + 32;
  context.fillStyle = token(COLORS.group);
  context.font = `600 32px ${UI}`;
  context.fillText(content.groupName, 10 + inset, y);
  y += 32 * 1.5 + 8;
  context.fillStyle = token(COLORS.text);
  context.font = `104px ${SENTENCE}`;
  context.fillText(content.name, 10 + inset, y);
  y += 104 * 1.15 + 12;
  context.font = `44px ${SENTENCE}`;
  for (const line of sceneLines) {
    context.fillText(line, 10 + inset, y);
    y += 44 * 1.5;
  }
  context.restore();

  // 테이프 240x66(왼쪽 420, 위 222, -3도)
  context.save();
  context.translate(420 + 120, 222 + 33);
  context.rotate((-3 * Math.PI) / 180);
  context.fillStyle = TAPE_COLOR;
  context.fillRect(-120, -33, 240, 66);
  context.restore();

  drawSource(context, icon, content.source);
  return canvasToPng(canvas);
}
