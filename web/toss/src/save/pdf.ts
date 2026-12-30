// 도형을 PDF로 그립니다. 글은 글자로 남아 찾고 읽어 줄 수 있습니다.
import gowunDodum from "@fonts/gowun-dodum.ttf?url";
import pretendard400 from "@fonts/pretendard-400.ttf?url";
import pretendard600 from "@fonts/pretendard-600.ttf?url";
import { GState, jsPDF } from "jspdf";
import { appGlyphs } from "../fonts/glyphs.ts";
import { base64Of } from "./base64.ts";
import { drawCanvas } from "./canvas.ts";
import { bakePictures, type Drawable } from "./pictures.ts";
import { rgba, type Font, type Shape } from "./shapes.ts";

const FONT_URLS = { "gowun-dodum": gowunDodum, "pretendard-400": pretendard400, "pretendard-600": pretendard600 } as const;
type FontName = keyof typeof FONT_URLS;
const PT_PER_PX = 0.75;
const RASTER_SCALE = 4;
/** 양과 막은 색이 많아 JPEG로 담습니다. 띠의 바탕까지 한 장이라 이은 자리가 없습니다. */
const PICTURE_QUALITY = 0.88;

function fontName({ family, weight }: Font): FontName {
  if (family === "Gowun Dodum") return "gowun-dodum";
  return weight >= 500 ? "pretendard-600" : "pretendard-400";
}

async function addFonts(pdf: jsPDF): Promise<void> {
  const fonts = await Promise.all(Object.entries(FONT_URLS).map(async ([name, url]) => ({ name, data: await base64Of(await (await fetch(url)).blob()) })));
  // 받은 차례가 아니라 정한 차례로 넣어, 같은 리포트면 같은 파일이 나옵니다.
  for (const { name, data } of fonts) {
    pdf.addFileToVFS(`${name}.ttf`, data);
    pdf.addFont(`${name}.ttf`, name, "normal");
  }
}

function setFill(pdf: jsPDF, color: string): void {
  const [red, green, blue, alpha] = rgba(color);
  pdf.setGState(new GState({ opacity: alpha }));
  pdf.setFillColor(red, green, blue);
  pdf.setTextColor(red, green, blue);
}

type TextShape = Extract<Shape, { kind: "text" }>;

/** 글꼴에 없는 글자(한자, 드문 한글)가 든 조각은 기기 글꼴로 그린 그림을 넣습니다. */
function drawTextAsImage(pdf: jsPDF, shape: TextShape): void {
  const { size } = shape.font;
  const area = { x: shape.x - size / 4, y: shape.baseline - size * 1.25, width: shape.width + size / 2, height: size * 1.75 };
  pdf.setGState(new GState({ opacity: 1 }));
  pdf.addImage(drawCanvas([shape], area, RASTER_SCALE), "PNG", area.x, area.y, area.width, area.height, undefined, "FAST");
}

function drawBox(pdf: jsPDF, { x, y, width, height, radius, fill, stroke }: Extract<Shape, { kind: "box" }>): void {
  if (fill !== null) {
    setFill(pdf, fill);
    pdf.roundedRect(x, y, width, height, radius, radius, "F");
  }
  if (stroke === null) return;
  const [red, green, blue, alpha] = rgba(stroke.color);
  const inset = stroke.width / 2;
  pdf.setGState(new GState({ opacity: alpha, "stroke-opacity": alpha }));
  pdf.setDrawColor(red, green, blue);
  pdf.setLineWidth(stroke.width);
  pdf.setLineDashPattern(stroke.dashed ? [stroke.width * 3, stroke.width * 3] : [], 0);
  pdf.roundedRect(x + inset, y + inset, width - stroke.width, height - stroke.width, Math.max(0, radius - inset), Math.max(0, radius - inset), "S");
}

function drawLine(pdf: jsPDF, { x1, y1, x2, y2, width, color }: Extract<Shape, { kind: "line" }>): void {
  const [red, green, blue, alpha] = rgba(color);
  pdf.setGState(new GState({ "stroke-opacity": alpha }));
  pdf.setDrawColor(red, green, blue);
  pdf.setLineWidth(width);
  pdf.setLineDashPattern([], 0);
  pdf.line(x1, y1, x2, y2);
}

export interface PdfPages {
  readonly title: string;
  readonly width: number;
  readonly height: number;
  readonly pages: readonly (readonly Shape[])[];
}

/** 쪽마다의 도형으로 PDF 한 개를 만듭니다. 자리와 크기의 단위는 px입니다. */
export async function drawPdf({ title, width, height, pages }: PdfPages): Promise<Blob> {
  const pdf = new jsPDF({ unit: "px", hotfixes: ["px_scaling"], format: [width, height], compress: true, putOnlyUsedFonts: true });
  pdf.setProperties({ title });
  pdf.setLanguage("ko");
  await addFonts(pdf);
  const glyphs = new Set(appGlyphs());
  const draw = (shape: Drawable) => {
    if (shape.kind === "image") {
      pdf.setGState(new GState({ opacity: 1 }));
      pdf.addImage(shape.canvas.toDataURL("image/jpeg", PICTURE_QUALITY), "JPEG", shape.x, shape.y, shape.width, shape.height, undefined, "FAST");
      return;
    }
    if (shape.kind === "box") { drawBox(pdf, shape); return; }
    if (shape.kind === "text" && [...shape.text].some((letter) => !glyphs.has(letter))) { drawTextAsImage(pdf, shape); return; }
    if (shape.kind === "line") { drawLine(pdf, shape); return; }
    setFill(pdf, shape.kind === "text" ? shape.color : shape.fill);
    if (shape.kind === "circle") { pdf.circle(shape.cx, shape.cy, shape.r, "F"); return; }
    if (shape.kind === "triangle") { pdf.triangle(shape.x, shape.y, shape.x + shape.width, shape.y, shape.x + shape.width / 2, shape.y + shape.height, "F"); return; }
    pdf.setFont(fontName(shape.font), "normal");
    pdf.setFontSize(shape.font.size * PT_PER_PX);
    pdf.text(shape.text, shape.x, shape.baseline, { charSpace: shape.font.spacing });
  };
  for (const [index, shapes] of pages.entries()) {
    if (index > 0) pdf.addPage([width, height]);
    // 쪽마다 굽고 버려, 그림이 한꺼번에 메모리에 쌓이지 않습니다.
    (await bakePictures(shapes)).forEach(draw);
  }
  return pdf.output("blob");
}
