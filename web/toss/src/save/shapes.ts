// 화면에 놓인 것을 그릴 도형으로 읽습니다. 자리와 색은 브라우저가 design CSS로 정한 그대로입니다.
export interface Box { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
export interface Stroke { readonly color: string; readonly width: number; readonly dashed: boolean }

/** 멈춘 막(design의 film.webp). cover이면 상자를 다 덮고, 아니면 폭이 상자의 widthRatio배입니다. at은 CSS background-position의 비율입니다. */
export interface Film { readonly src: string; readonly size: "cover" | { readonly widthRatio: number }; readonly at: readonly [x: number, y: number] }

/** 자리와 폭은 쪽의 왼쪽 위에서 잰 px. 소품은 정사각형 칸에 맞추고 그림자가 있습니다. */
export interface PlacedSticker { readonly src: string; readonly x: number; readonly y: number; readonly width: number; readonly turn: number; readonly isProp: boolean }

export type Shape =
  /** 양과 스티커, 그 바탕. 여러 그림을 한 장으로 굽습니다(pictures.ts). 바탕은 ground까지이고, 그 밖으로 나온 양의 둘레는 종이의 색입니다. */
  | ({ readonly kind: "picture"; readonly ground: Box; readonly fill: string; readonly film: Film | null; readonly stickers: readonly PlacedSticker[] } & Box)
  | ({ readonly kind: "box"; readonly radius: number; readonly fill: string | null; readonly stroke: Stroke | null } & Box)
  | { readonly kind: "line"; readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number; readonly width: number; readonly color: string }
  /** 아래로 뾰족한 세모 */
  | ({ readonly kind: "triangle"; readonly fill: string } & Box)
  | { readonly kind: "circle"; readonly cx: number; readonly cy: number; readonly r: number; readonly fill: string }
  | { readonly kind: "text"; readonly text: string; readonly x: number; readonly baseline: number; readonly width: number; readonly font: Font; readonly color: string };

export interface Font { readonly family: string; readonly weight: number; readonly size: number; readonly spacing: number }

/** 화면 낭독기만 읽는 글(리포트 달력)은 그리지 않습니다. */
const NOT_DRAWN = ".spoken";
const TRANSPARENT = "rgba(0, 0, 0, 0)";
export const PAPER = "rgb(255, 255, 255)";

const px = (value: string) => Number.parseFloat(value) || 0;

/** "rgb(…) 0px 0px 0px 1px inset"처럼 테두리로 쓰는 안쪽 그림자 */
function insetStroke(shadow: string): Stroke | null {
  const [, color, width] = /^(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+)px inset$/.exec(shadow) ?? [];
  return color === undefined || width === undefined ? null : { color, width: Number(width), dashed: false };
}

/** "rgb(…) 0px -4px 0px 0px inset"처럼 상자의 아래(-)나 위(+)에 긋는 줄로 쓰는 안쪽 그림자 */
function insetLine(shadow: string, { x, y, width, height }: Box): Shape[] {
  const [, color, offset] = /^(rgba?\([^)]*\)) 0px (-?[\d.]+)px 0px 0px inset$/.exec(shadow) ?? [];
  if (color === undefined || Number(offset) === 0) return [];
  const thick = Math.abs(Number(offset));
  const top = Number(offset) < 0 ? y + height - thick : y;
  return [{ kind: "box", x, y: top, width, height: thick, radius: 0, fill: color, stroke: null }];
}

/** 위에서 아래로 되풀이하는 줄무늬(챙길 것이 많은 달) */
function stripes(image: string, place: Box): Shape[] {
  const [, color, thick, , step] = /^repeating-linear-gradient\((rgba?\([^)]*\)) 0px, \1 ([\d.]+)px, (rgba?\([^)]*\)) \2px, \3 ([\d.]+)px\)$/.exec(image) ?? [];
  if (color === undefined) return [];
  const gap = Number(step);
  return Array.from({ length: Math.ceil(place.height / gap) }, (_, index) => {
    const top = index * gap;
    return { kind: "box", x: place.x, y: place.y + top, width: place.width, height: Math.min(Number(thick), place.height - top), radius: 0, fill: color, stroke: null };
  });
}

/** 옆 테두리가 투명해 아래로 뾰족해진 세모(10년의 칸에서 올해를 가리킴) */
function borderTriangle(style: CSSStyleDeclaration, { x, y }: Box): Shape[] {
  if (style.borderLeftColor !== TRANSPARENT || style.borderTopColor === TRANSPARENT || px(style.borderTopWidth) === 0) return [];
  const moved = style.transform === "none" ? 0 : new DOMMatrix(style.transform).e;
  return [{ kind: "triangle", x: x + moved, y, width: px(style.borderLeftWidth) + px(style.borderRightWidth), height: px(style.borderTopWidth), fill: style.borderTopColor }];
}

/** 달의 막대처럼 ::before와 ::after로 그린 면 */
function pseudoShapes(element: Element, origin: DOMRect): Shape[] {
  const rect = element.getBoundingClientRect();
  return ["::before", "::after"].flatMap((name) => {
    const style = getComputedStyle(element, name);
    if (style.content === "none" || style.position !== "absolute") return [];
    const place = { x: rect.left - origin.left + px(style.left), y: rect.top - origin.top + px(style.top), width: px(style.width), height: px(style.height) };
    if (place.height === 0) return borderTriangle(style, place);
    const fill: Shape[] = style.backgroundColor === TRANSPARENT ? [] : [{ kind: "box", ...place, radius: 0, fill: style.backgroundColor, stroke: null }];
    return [...fill, ...stripes(style.backgroundImage, place)];
  });
}

/** 양과 스티커가 놓이는 곳. 띠와 막은 바탕까지 함께 한 장으로 굽습니다. */
const PICTURE = ".film, .head, .stickers";
/** 스티커의 그림자가 번지는 만큼 */
const SHADOW_SPILL = 6;

function filmOf(style: CSSStyleDeclaration): Film | null {
  const [, src] = /url\("?([^")]+)"?\)/.exec(style.backgroundImage) ?? [];
  if (src === undefined) return null;
  const [x = 50, y = 50] = style.backgroundPosition.split(" ").map((part) => Number.parseFloat(part));
  return { src, size: style.backgroundSize === "cover" ? "cover" : { widthRatio: px(style.backgroundSize) / 100 }, at: [x / 100, y / 100] };
}

function placedSticker(stick: HTMLElement, origin: DOMRect): PlacedSticker[] {
  const square = stick.parentElement?.getBoundingClientRect();
  const image = stick.querySelector("img");
  const src = image?.src ?? stick.querySelector("image")?.href.baseVal;
  if (square === undefined || src === undefined) return [];
  const value = (name: string) => Number(stick.style.getPropertyValue(name));
  return [{
    src,
    x: square.left - origin.left + (value("--x") / 100) * square.width,
    y: square.top - origin.top + (value("--y") / 100) * square.height,
    width: (value("--w") / 100) * square.width,
    turn: value("--turn"),
    isProp: image?.matches(".prop") ?? false,
  }];
}

/** 칸과, 칸보다 키가 크거나 기울어 밖으로 나온 스티커를 모두 담는 자리. 넘친 것을 자르는 띠는 칸 그대로입니다. */
function areaWithStickers(element: Element, sticks: readonly HTMLElement[], origin: DOMRect): Box {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  const isClipped = getComputedStyle(element).overflowY === "hidden";
  const rects = isClipped ? [] : sticks.map((stick) => stick.getBoundingClientRect());
  const area = {
    left: Math.min(left, ...rects.map((rect) => rect.left - SHADOW_SPILL)),
    top: Math.min(top, ...rects.map((rect) => rect.top - SHADOW_SPILL)),
    right: Math.max(right, ...rects.map((rect) => rect.right + SHADOW_SPILL)),
    bottom: Math.max(bottom, ...rects.map((rect) => rect.bottom + SHADOW_SPILL)),
  };
  return { x: area.left - origin.left, y: area.top - origin.top, width: area.right - area.left, height: area.bottom - area.top };
}

function pictureShape(element: Element, origin: DOMRect): Shape {
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const sticks = [...element.querySelectorAll<HTMLElement>(".stick")];
  return {
    kind: "picture",
    ...areaWithStickers(element, sticks, origin),
    ground: { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height },
    fill: style.backgroundColor === TRANSPARENT ? PAPER : style.backgroundColor,
    film: filmOf(style),
    stickers: sticks.flatMap((stick) => placedSticker(stick, origin)),
  };
}

/** 글 옆에 홀로 놓인 소품 */
function propShape(image: HTMLImageElement, origin: DOMRect): Shape {
  const { left, top, width, height } = image.getBoundingClientRect();
  const place = { x: left - origin.left, y: top - origin.top, width, height };
  const area = { x: place.x - SHADOW_SPILL, y: place.y - SHADOW_SPILL, width: width + SHADOW_SPILL * 2, height: height + SHADOW_SPILL * 2 };
  return { kind: "picture", ...area, ground: place, fill: PAPER, film: null, stickers: [{ src: image.src, x: place.x, y: place.y, width, turn: 0, isProp: true }] };
}

/** 사방을 두른 테두리 */
function borderStroke(style: CSSStyleDeclaration): Stroke | null {
  const width = px(style.borderLeftWidth);
  return width === 0 || px(style.borderRightWidth) === 0 ? null : { color: style.borderLeftColor, width, dashed: style.borderLeftStyle === "dashed" };
}

function boxShapes(element: Element, origin: DOMRect): Shape[] {
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const place = { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height };
  const fill = style.backgroundColor === TRANSPARENT ? null : style.backgroundColor;
  const stroke = insetStroke(style.boxShadow) ?? borderStroke(style);
  const radius = Math.min(px(style.borderTopLeftRadius), rect.width / 2, rect.height / 2);
  const shapes: Shape[] = fill === null && stroke === null ? [] : [{ kind: "box", ...place, radius, fill, stroke }];
  // 왼쪽에만 있는 테두리는 이어진 날을 묶는 줄입니다.
  const leftLine = px(style.borderLeftWidth);
  if (stroke === null && leftLine > 0) shapes.push({ kind: "box", ...place, width: leftLine, radius: 0, fill: style.borderLeftColor, stroke: null });
  const topLine = px(style.borderTopWidth);
  // 위에만 있는 테두리는 항목을 나누는 가는 줄입니다.
  if (stroke === null && topLine > 0) shapes.push({ kind: "box", ...place, height: topLine, radius: 0, fill: style.borderTopColor, stroke: null });
  const bottomLine = px(style.borderBottomWidth);
  if (stroke === null && bottomLine > 0) shapes.push({ kind: "box", ...place, y: place.y + place.height - bottomLine, height: bottomLine, radius: 0, fill: style.borderBottomColor, stroke: null });
  return [...shapes, ...insetLine(style.boxShadow, place), ...stripes(style.backgroundImage, place)];
}

function rectShape(rect: SVGRectElement, origin: DOMRect): Shape {
  const { left, top, width, height } = rect.getBoundingClientRect();
  return { kind: "box", x: left - origin.left, y: top - origin.top, width, height, radius: 0, fill: getComputedStyle(rect).fill, stroke: null };
}

function lineShape(line: SVGLineElement, origin: DOMRect): Shape {
  const matrix = line.getScreenCTM();
  if (matrix === null) throw new Error("선의 자리를 알 수 없음");
  const at = (x: SVGAnimatedLength, y: SVGAnimatedLength) => new DOMPoint(x.baseVal.value, y.baseVal.value).matrixTransform(matrix);
  const start = at(line.x1, line.y1);
  const end = at(line.x2, line.y2);
  const { stroke, strokeWidth } = getComputedStyle(line);
  return { kind: "line", x1: start.x - origin.left, y1: start.y - origin.top, x2: end.x - origin.left, y2: end.y - origin.top, width: px(strokeWidth) * matrix.a, color: stroke };
}

function circleShape(circle: SVGCircleElement, origin: DOMRect): Shape {
  const { left, top, width } = circle.getBoundingClientRect();
  return { kind: "circle", cx: left - origin.left + width / 2, cy: top - origin.top + width / 2, r: width / 2, fill: getComputedStyle(circle).fill };
}

const measuring = document.createElement("canvas").getContext("2d");

export const cssFont = ({ family, weight, size }: Font) => `${String(weight)} ${String(size)}px "${family}", sans-serif`;

/** 글자 상자의 위에서 밑줄(baseline)까지 */
function ascentOf(font: Font): number {
  if (measuring === null) throw new Error("canvas를 쓸 수 없음");
  measuring.font = cssFont(font);
  return measuring.measureText("가").fontBoundingBoxAscent;
}

function fontOf(style: CSSStyleDeclaration): Font {
  return {
    family: style.fontFamily.split(",")[0]?.replaceAll(/["']/g, "").trim() ?? "",
    weight: Number(style.fontWeight),
    size: px(style.fontSize),
    spacing: px(style.letterSpacing),
  };
}

/** 글을 화면의 줄마다 한 조각으로 나눕니다. */
function textShapes(node: Text, origin: DOMRect): Shape[] {
  const parent = node.parentElement;
  if (parent === null || node.data.trim() === "") return [];
  const style = getComputedStyle(parent);
  const font = fontOf(style);
  const ascent = ascentOf(font);
  const lines: { text: string; left: number; right: number; top: number }[] = [];
  const range = document.createRange();
  let index = 0;
  for (const letter of node.data) {
    range.setStart(node, index);
    range.setEnd(node, index += letter.length);
    const rect = range.getClientRects()[0];
    if (rect === undefined || rect.width === 0) continue;
    const line = lines.at(-1);
    if (line !== undefined && Math.abs(line.top - rect.top) < font.size / 2) Object.assign(line, { text: line.text + letter, right: rect.right });
    else lines.push({ text: letter, left: rect.left, right: rect.right, top: rect.top });
  }
  return lines.map(({ text, left, right, top }) => ({
    kind: "text", text: text.trimEnd(), x: left - origin.left, baseline: top - origin.top + ascent, width: right - left, font, color: style.color,
  }));
}

const faded = (color: string, opacity: number) => {
  const [red, green, blue, alpha] = rgba(color);
  return `rgba(${[red, green, blue, alpha * opacity].join(", ")})`;
};

function withOpacity(shape: Shape, opacity: number): Shape {
  switch (shape.kind) {
    case "box": return { ...shape, fill: shape.fill === null ? null : faded(shape.fill, opacity), stroke: shape.stroke === null ? null : { ...shape.stroke, color: faded(shape.stroke.color, opacity) } };
    case "circle": case "triangle": return { ...shape, fill: faded(shape.fill, opacity) };
    case "picture": return shape;
    case "line": case "text": return { ...shape, color: faded(shape.color, opacity) };
  }
}

/** page 안의 것을 아래에 깔린 차례대로. 자리는 page의 왼쪽 위에서 잽니다. */
export function shapesOf(page: Element): readonly Shape[] {
  const origin = page.getBoundingClientRect();
  const read = (node: Node, inPicture = false): Shape[] => {
    if (node instanceof Text) return textShapes(node, origin);
    if (node instanceof SVGCircleElement) return [circleShape(node, origin)];
    if (node instanceof SVGRectElement) return [rectShape(node, origin)];
    if (node instanceof SVGLineElement) return [lineShape(node, origin)];
    if (node instanceof HTMLImageElement) return [propShape(node, origin)];
    if (!(node instanceof Element) || node.matches(NOT_DRAWN)) return [];
    if (node.matches(".stickers") && inPicture) return [];
    const isPicture = node.matches(PICTURE);
    const own = isPicture ? [pictureShape(node, origin)] : [...boxShapes(node, origin), ...pseudoShapes(node, origin)];
    const shapes = node.matches(".stickers") ? own : [...own, ...[...node.childNodes].flatMap((child) => read(child, inPicture || isPicture))];
    const opacity = Number(getComputedStyle(node).opacity);
    return opacity === 1 ? shapes : shapes.map((shape) => withOpacity(shape, opacity));
  };
  return read(page);
}

/** "rgb(1, 2, 3)", "rgba(1, 2, 3, 0.5)" */
export function rgba(color: string): readonly [red: number, green: number, blue: number, alpha: number] {
  const [red, green, blue, alpha = 1] = [...color.matchAll(/[\d.]+/g)].map(Number);
  if (!color.startsWith("rgb") || red === undefined || green === undefined || blue === undefined) throw new Error(`읽지 못하는 색: ${color}`);
  return [red, green, blue, alpha];
}
