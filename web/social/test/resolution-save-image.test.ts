import { describe, expect, test } from "vitest";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { balancedLines, drawResolutionSaveImage, type SaveContext, type SaveEnv } from "../src/scripts/resolution/save-image.ts";
import { SAVE_PROPS, type SavePropName } from "../src/tests/new-year-resolution/save-props.ts";

const content = loadNewYearResolution();
const ui = { saveHeader: content.ui.saveHeader, imageSource: content.ui.imageSource };
const props = Object.fromEntries(SAVE_PROPS.map((name) => [name, `/props/${name}.webp`])) as Record<SavePropName, string>;

/** 그리기를 기록만 하는 canvas. 글 폭은 글자 수 × 글꼴 크기의 0.8로(한글 손글씨 실측에 가까운 값) 셉니다. */
function recordingEnv() {
  const texts: string[] = [];
  const images: string[] = [];
  const canvases: { width: number; height: number }[] = [];
  const fontLoads: string[] = [];
  let font = "";
  const context: SaveContext<string> = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetY: 0,
    textBaseline: "alphabetic",
    textAlign: "start",
    get font() {
      return font;
    },
    set font(value: string) {
      font = value;
    },
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    fillRect() {},
    beginPath() {},
    moveTo() {},
    bezierCurveTo() {},
    stroke() {},
    roundRect() {},
    clip() {},
    drawImage(image: string) {
      images.push(image);
    },
    fillText(text: string) {
      texts.push(text);
    },
    measureText(text: string) {
      const size = Number(/(\d+)px/.exec(font)?.[1] ?? 0);
      return { width: [...text].length * size * 0.8 };
    },
  };
  const env: SaveEnv<string> = {
    loadFonts: async (specs) => {
      fontLoads.push(...specs.map(([spec]) => spec));
    },
    loadImage: async (src) => ({ source: src, width: 720, height: 960 }),
    createCanvas(width, height) {
      canvases.push({ width, height });
      return { context, toBlob: async () => new Blob(["png"], { type: "image/png" }) };
    },
  };
  return { env, texts, images, canvases, fontLoads };
}

describe("신년 목표 저장 그림", () => {
  test("1080x1920이고 그린 글은 saveHeader, 이름, 장면, imageSource뿐(같이 하기, 사주 없음)", async () => {
    for (const result of content.results) {
      const record = recordingEnv();
      const blob = await drawResolutionSaveImage({ name: result.name, scene: result.scene, image: `/r/${result.id}.webp` }, ui, props, record.env);
      expect(blob.type).toBe("image/png");
      expect(record.canvases).toEqual([{ width: 1080, height: 1920 }]);
      const [header, ...rest] = record.texts;
      const source = rest.pop();
      expect(header).toBe(ui.saveHeader);
      expect(source).toBe(ui.imageSource);
      // 남은 글은 이름 줄(1~2) 다음 장면 줄(1~2)이고, 이어 붙이면 원고 그대로
      const joined = rest.join(" ");
      expect(joined).toBe(`${result.name} ${result.scene}`);
      expect(rest.length).toBeGreaterThanOrEqual(2);
      expect(rest.length).toBeLessThanOrEqual(4);
    }
  });

  test("글꼴을 먼저 불러오고 결과 그림, 종이, 쪽지, 테이프, 별, 연필, 앱 아이콘을 씀", async () => {
    const record = recordingEnv();
    await drawResolutionSaveImage({ name: "이름", scene: "장면", image: "/r/body-proof.webp" }, ui, props, record.env);
    expect(record.fontLoads.some((spec) => spec.includes("Gaegu"))).toBe(true);
    expect(record.fontLoads.some((spec) => spec.includes("Gowun Dodum"))).toBe(true);
    expect(new Set(record.images)).toEqual(new Set(["/r/body-proof.webp", ...Object.values(props)]));
  });
});

describe("balancedLines", () => {
  const measure = (text: string) => [...text].length * 10;

  test("한 줄에 들어가면 한 줄", () => {
    expect(balancedLines(measure, "가나 다라", 100, 2)).toEqual(["가나 다라"]);
  });

  test("두 줄이면 두 줄 폭이 가장 비슷하게 띄어쓰기에서 나눔", () => {
    // 앞에서 채우면 ["가나 다라 마바", "사아자차"](80, 40), 고르게 나누면 ["가나 다라", "마바 사아자차"](50, 70)
    expect(balancedLines(measure, "가나 다라 마바 사아자차", 100, 2)).toEqual(["가나 다라", "마바 사아자차"]);
  });

  test("띄어쓰기 없는 긴 글은 앞에서 채운 줄 그대로", () => {
    expect(balancedLines(measure, "가나다라마바사아", 50, 2)).toEqual(["가나다라마", "바사아"]);
  });
});
