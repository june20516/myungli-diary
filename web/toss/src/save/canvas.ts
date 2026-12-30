// 도형을 그림으로 그립니다. 공유할 그림과, PDF 글꼴에 없는 글자에 씁니다.
import type { Drawable } from "./pictures.ts";
import { cssFont, type Box } from "./shapes.ts";

function drawShape(context: CanvasRenderingContext2D, shape: Drawable): void {
  switch (shape.kind) {
    case "image":
      context.drawImage(shape.canvas, shape.x, shape.y, shape.width, shape.height);
      return;
    case "circle":
      context.fillStyle = shape.fill;
      context.beginPath();
      context.arc(shape.cx, shape.cy, shape.r, 0, 2 * Math.PI);
      context.fill();
      return;
    case "triangle":
      context.fillStyle = shape.fill;
      context.beginPath();
      context.moveTo(shape.x, shape.y);
      context.lineTo(shape.x + shape.width, shape.y);
      context.lineTo(shape.x + shape.width / 2, shape.y + shape.height);
      context.fill();
      return;
    case "line":
      context.strokeStyle = shape.color;
      context.lineWidth = shape.width;
      context.setLineDash([]);
      context.beginPath();
      context.moveTo(shape.x1, shape.y1);
      context.lineTo(shape.x2, shape.y2);
      context.stroke();
      return;
    case "text":
      context.fillStyle = shape.color;
      context.font = cssFont(shape.font);
      context.fontKerning = "none";
      context.letterSpacing = `${String(shape.font.spacing)}px`;
      context.fillText(shape.text, shape.x, shape.baseline);
      return;
    case "box": {
      const inset = (shape.stroke?.width ?? 0) / 2;
      context.beginPath();
      context.roundRect(shape.x + inset, shape.y + inset, shape.width - inset * 2, shape.height - inset * 2, Math.max(0, shape.radius - inset));
      if (shape.fill !== null) { context.fillStyle = shape.fill; context.fill(); }
      if (shape.stroke === null) return;
      context.strokeStyle = shape.stroke.color;
      context.lineWidth = shape.stroke.width;
      context.setLineDash(shape.stroke.dashed ? [shape.stroke.width * 3, shape.stroke.width * 3] : []);
      context.stroke();
    }
  }
}

/** area만큼을 scale배로 그립니다. */
export function drawCanvas(shapes: readonly Drawable[], area: Box, scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(area.width * scale);
  canvas.height = Math.ceil(area.height * scale);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("canvas를 쓸 수 없음");
  context.scale(scale, scale);
  context.translate(-area.x, -area.y);
  for (const shape of shapes) drawShape(context, shape);
  return canvas;
}
