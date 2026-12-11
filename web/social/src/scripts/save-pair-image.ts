// "우리 궁합 이미지로 저장"(design 신년 취미 README "친구와 나 그림" 1080x1920, AQ5 F22).
// '친구와 나' 칸(두 폴라로이드와 이름, 우리 궁합 퍼센트와 척도 스티커, 같이 해 볼 일 한 줄)과 테스트 주소, 출처만 담습니다.
// 사주, 생년월일, 참여 숫자는 넣지 않습니다. 종이와 출처는 결과 저장 그림과 같고, 글 넘침은 canvas-text.ts가 design v2.md 2절을 따릅니다.
import { fitText, type FitRule, type FittedText, type MeasureAt } from "./canvas-text.ts";
import { HEADER, SAVE_WIDTH, SENTENCE, TAPE_COLOR, UI, canvasToPng, createPaper, drawCover, drawSource, loadImage, token } from "./save-image.ts";

export interface PairImageContent {
  /** 머리 `pairTitle`. */
  readonly title: string;
  /** 왼쪽 폴라로이드(친구) 이름 줄 `pairFriendName`을 채운 글. */
  readonly friendName: string;
  /** 오른쪽 폴라로이드(나) 이름 줄 `pairMyName`을 채운 글. */
  readonly myName: string;
  /** `pairLabel`. */
  readonly label: string;
  readonly percent: number;
  /** `pairPercent`의 숫자 앞 글과 뒤 글("%"). */
  readonly percentBefore: string;
  readonly percentAfter: string;
  /** 척도 문구와 이모지. */
  readonly scale: string;
  readonly scaleEmoji: string;
  /** 쌍 한 줄 `pairs[].line`. */
  readonly line: string;
  /** 테스트 첫 주소에서 `https://`와 끝 `/`를 뺀 글. */
  readonly url: string;
  /** 출처 `imageSource`. */
  readonly source: string;
}

/** 글 자리(design slots-v2.json `save-pair` 상태). */
export const PAIR_SLOTS = {
  title: { width: 820, lines: 1, size: 52, min: 42 },
  name: { width: 360, lines: 2, size: 40, min: 32 },
  label: { width: 840, lines: 1, size: 36, min: 30 },
  scale: { width: 728, lines: 1, size: 48, min: 40 },
  line: { width: 840, lines: 2, size: 48, balance: true },
} as const satisfies Record<string, FitRule>;

/** 테스트 첫 주소를 그림에 쓰는 글로(`https://`와 끝 `/`를 뺌). */
export function displayUrl(href: string): string {
  return href.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

const COLORS = {
  text: "--color-neutral-900",
  secondary: "--color-text-secondary",
  primary: "--color-action-primary",
  stickerBg: "--color-gold-50",
  stickerLine: "--color-gold-200",
} as const;

const CENTER_X = SAVE_WIDTH / 2;
const POLAROID = { top: 290, width: 400, inset: 20, bottomInset: 28, image: 360, nameGap: 16, lineHeight: 1.3 } as const;
/** 친구(왼쪽)와 나(오른쪽) 장의 자리와 기울기, 테이프 기울기. */
const CARDS = [
  { left: 110, rotate: -3, tapeRotate: -3 },
  { left: 570, rotate: 2.5, tapeRotate: 4 },
] as const;
const PERCENT = { top: 960, lineHeight: 220, size: 200, unitSize: 88, unitGap: 4 } as const;
const STICKER = { top: 1210, paddingX: 24, paddingY: 8, lineHeight: 1.5, radius: 12, border: 2, rotate: -3 } as const;
const PAIR_LINE = { top: 1370, lineHeight: 1.5 } as const;
const URL_LINE = { left: 132, bottomFromEnd: 180, size: 32 } as const;

const degrees = (value: number): number => (value * Math.PI) / 180;

function measurer(context: CanvasRenderingContext2D, font: (size: number) => string): MeasureAt {
  return (text, size) => {
    context.font = font(size);
    return context.measureText(text).width;
  };
}

const sentenceFont = (size: number): string => `${size}px ${SENTENCE}`;

/** 폴라로이드 한 장: 흰 바탕과 그림자, 1:1 그림, 이름 줄(가운데), 위 가운데 테이프. 회전은 장 가운데 기준. */
function drawPolaroid(context: CanvasRenderingContext2D, image: HTMLImageElement, name: FittedText, card: (typeof CARDS)[number]): void {
  const lineHeight = name.size * POLAROID.lineHeight;
  const height = POLAROID.inset + POLAROID.image + POLAROID.nameGap + name.lines.length * lineHeight + POLAROID.bottomInset;
  context.save();
  context.translate(card.left + POLAROID.width / 2, POLAROID.top + height / 2);
  context.rotate(degrees(card.rotate));
  context.translate(-POLAROID.width / 2, -height / 2);
  context.shadowColor = "rgb(43 43 42 / 0.16)";
  context.shadowBlur = 32;
  context.shadowOffsetY = 8;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, POLAROID.width, height);
  context.shadowColor = "transparent";
  // 화면 폴라로이드와 같은 object-position 50% 30%
  drawCover(context, image, POLAROID.inset, POLAROID.inset, POLAROID.image, POLAROID.image, 0.3);
  context.fillStyle = token(COLORS.text);
  context.font = sentenceFont(name.size);
  context.textAlign = "center";
  context.textBaseline = "middle";
  let y = POLAROID.inset + POLAROID.image + POLAROID.nameGap + lineHeight / 2;
  for (const line of name.lines) {
    context.fillText(line, POLAROID.width / 2, y);
    y += lineHeight;
  }
  // 테이프 150x44, 장 위 가운데에서 위로 20
  context.translate(POLAROID.width / 2, -20 + 22);
  context.rotate(degrees(card.tapeRotate - card.rotate));
  context.fillStyle = TAPE_COLOR;
  context.fillRect(-75, -22, 150, 44);
  context.restore();
}

/** 퍼센트: 숫자 200px와 뒤 글 88px(왼쪽 4)를 같은 바닥선에 한 줄 가운데로. */
function drawPercent(context: CanvasRenderingContext2D, content: PairImageContent): void {
  const number = `${content.percentBefore}${content.percent}`;
  // 글자 상자 값(fontBoundingBox)은 그때의 textBaseline 기준이라 바닥선 기준으로 잽니다.
  context.textBaseline = "alphabetic";
  context.font = sentenceFont(PERCENT.size);
  const numberMetrics = context.measureText(number);
  context.font = sentenceFont(PERCENT.unitSize);
  const unitWidth = content.percentAfter === "" ? 0 : context.measureText(content.percentAfter).width + PERCENT.unitGap;
  const left = CENTER_X - (numberMetrics.width + unitWidth) / 2;
  // 줄 상자(위 960, 높이 220) 안 가운데에 200px 글자 상자를 두고 그 바닥선을 함께 씁니다.
  const ascent = numberMetrics.fontBoundingBoxAscent;
  const descent = numberMetrics.fontBoundingBoxDescent;
  const baseline = PERCENT.top + (PERCENT.lineHeight - (ascent + descent)) / 2 + ascent;
  context.fillStyle = token(COLORS.primary);
  context.textAlign = "left";
  context.font = sentenceFont(PERCENT.size);
  context.fillText(number, left, baseline);
  if (content.percentAfter !== "") {
    context.font = sentenceFont(PERCENT.unitSize);
    context.fillText(content.percentAfter, left + numberMetrics.width + PERCENT.unitGap, baseline);
  }
}

/** 척도 스티커: 화면 스티커 재료를 키움(금색 바탕, 2px 테두리, 모서리 12, 안쪽 8, 24, -3도). 문구 뒤에 공백과 이모지(시스템 글꼴). */
function drawSticker(context: CanvasRenderingContext2D, scale: FittedText, emoji: string): void {
  const text = scale.lines[0] ?? "";
  context.font = sentenceFont(scale.size);
  const textWidth = context.measureText(text).width;
  const tail = emoji === "" ? "" : ` ${emoji}`;
  context.font = `${scale.size}px system-ui, sans-serif`;
  const tailWidth = tail === "" ? 0 : context.measureText(tail).width;
  const width = STICKER.paddingX * 2 + textWidth + tailWidth;
  const height = STICKER.paddingY * 2 + scale.size * STICKER.lineHeight;
  context.save();
  context.translate(CENTER_X, STICKER.top + height / 2);
  context.rotate(degrees(STICKER.rotate));
  context.beginPath();
  context.roundRect(-width / 2, -height / 2, width, height, STICKER.radius);
  context.closePath();
  context.shadowColor = "rgb(43 43 42 / 0.08)";
  context.shadowBlur = 12;
  context.shadowOffsetY = 4;
  context.fillStyle = token(COLORS.stickerBg);
  context.fill();
  context.shadowColor = "transparent";
  context.lineWidth = STICKER.border;
  context.strokeStyle = token(COLORS.stickerLine);
  context.stroke();
  context.fillStyle = token(COLORS.text);
  context.textAlign = "left";
  context.textBaseline = "middle";
  const left = -width / 2 + STICKER.paddingX;
  context.font = sentenceFont(scale.size);
  context.fillText(text, left, 0);
  if (tail !== "") {
    context.font = `${scale.size}px system-ui, sans-serif`;
    context.fillText(tail, left + textWidth, 0);
  }
  context.restore();
}

export async function drawPairImage(content: PairImageContent, friendImageSrc: string, myImageSrc: string, iconSrc: string): Promise<Blob> {
  await Promise.all([
    document.fonts.load(sentenceFont(PAIR_SLOTS.title.size), content.title),
    document.fonts.load(sentenceFont(PAIR_SLOTS.name.size), `${content.friendName}${content.myName}`),
    document.fonts.load(sentenceFont(PERCENT.size), `${content.percentBefore}${content.percent}${content.percentAfter}`),
    document.fonts.load(sentenceFont(PAIR_SLOTS.scale.size), `${content.scale}${content.line}`),
    document.fonts.load(`600 ${PAIR_SLOTS.label.size}px ${UI}`, `${content.label}${content.source}`),
    document.fonts.load(`500 ${URL_LINE.size}px ${UI}`, content.url),
  ]);
  const [friendImage, myImage, icon] = await Promise.all([loadImage(friendImageSrc), loadImage(myImageSrc), loadImage(iconSrc)]);
  const { canvas, context } = createPaper();
  const sentence = measurer(context, sentenceFont);
  const label = measurer(context, (size) => `600 ${size}px ${UI}`);

  // 머리: 결과 저장 "2027년 첫 장"과 같은 자리
  const title = fitText(sentence, content.title, PAIR_SLOTS.title);
  context.fillStyle = token(COLORS.text);
  context.textAlign = "left";
  context.textBaseline = "top";
  context.font = sentenceFont(title.size);
  context.fillText(title.lines[0] ?? "", HEADER.x, HEADER.y);

  drawPolaroid(context, friendImage, fitText(sentence, content.friendName, PAIR_SLOTS.name), CARDS[0]);
  drawPolaroid(context, myImage, fitText(sentence, content.myName, PAIR_SLOTS.name), CARDS[1]);

  // 우리 궁합(위 900, 가운데)
  const labelText = fitText(label, content.label, PAIR_SLOTS.label);
  context.fillStyle = token(COLORS.secondary);
  context.textAlign = "center";
  context.textBaseline = "top";
  context.font = `600 ${labelText.size}px ${UI}`;
  context.fillText(labelText.lines[0] ?? "", CENTER_X, 900);

  drawPercent(context, content);
  drawSticker(context, fitText(sentence, content.scale, PAIR_SLOTS.scale), content.scaleEmoji);

  // 같이 해 볼 일(위 1370, 가운데, 균형 꺾기, 두 줄까지)
  const pairLine = fitText(sentence, content.line, PAIR_SLOTS.line);
  context.fillStyle = token(COLORS.text);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = sentenceFont(pairLine.size);
  const pairLineHeight = pairLine.size * PAIR_LINE.lineHeight;
  pairLine.lines.forEach((line, index) => context.fillText(line, CENTER_X, PAIR_LINE.top + pairLineHeight * (index + 0.5)));

  // 테스트 주소(왼쪽 132, 아래 180)
  context.fillStyle = token(COLORS.secondary);
  context.textAlign = "left";
  context.textBaseline = "bottom";
  context.font = `500 ${URL_LINE.size}px ${UI}`;
  context.fillText(content.url, URL_LINE.left, canvas.height - URL_LINE.bottomFromEnd);

  drawSource(context, icon, content.source);
  return canvasToPng(canvas);
}
