import sharp from "sharp";
import { beforeEach, describe, expect, test, vi } from "vitest";

/** satori에 넘긴 그림 나무의 글(문자열 자식)을 모읍니다. */
const drawnTexts: string[] = [];

function collectTexts(node: unknown): void {
  if (typeof node === "string") {
    drawnTexts.push(node);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach(collectTexts);
    return;
  }
  if (typeof node === "object" && node !== null && "props" in node) {
    const props = (node as { props: { children?: unknown } }).props;
    collectTexts(props.children);
  }
}

vi.mock("satori", async (importOriginal) => {
  const actual = await importOriginal<typeof import("satori")>();
  const recording: typeof actual.default = (element, options) => {
    collectTexts(element);
    return actual.default(element, options);
  };
  return { ...actual, default: recording };
});

const { OG_NOTE, renderResolutionOg } = await import("../src/og/resolution.ts");
const { loadNewYearResolution } = await import("../src/tests/new-year-resolution/load.ts");
const { NOTE_CURL, NOTE_STRIP, NOTE_PROP_BORDER } = await import("../src/draw/note.ts");
const { loadAppName } = await import("../src/copy/app-name.ts");

const LONGEST_NAME = "매일 스트레칭으로 다리 찢기 성공";

describe("renderResolutionOg", () => {
  beforeEach(() => {
    drawnTexts.length = 0;
  });

  test("1200x630 PNG이고 그린 글은 saveHeader, 이름, 장면, 앱 이름뿐", async () => {
    const content = loadNewYearResolution();
    const result = content.results.find((entry) => entry.name === LONGEST_NAME);
    if (!result) throw new Error(LONGEST_NAME);
    const png = await renderResolutionOg(result, content.ui.saveHeader);
    const meta = await sharp(png).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["png", 1200, 630]);
    expect(new Set(drawnTexts)).toEqual(new Set([content.ui.saveHeader, result.name, result.scene, loadAppName()]));
  }, 60_000);

  test("이모지 장면(body-proof)도 1200x630 PNG로 그림", async () => {
    const content = loadNewYearResolution();
    const result = content.results.find((entry) => entry.id === "body-proof");
    if (!result) throw new Error("body-proof");
    const meta = await sharp(await renderResolutionOg(result, content.ui.saveHeader)).metadata();
    expect([meta.width, meta.height]).toEqual([1200, 630]);
  }, 60_000);

  test("Noto Emoji 표에 없는 이모지는 그리지 않음", async () => {
    const result = loadNewYearResolution().results[0];
    if (!result) throw new Error("결과 없음");
    await expect(renderResolutionOg({ ...result, scene: "새 이모지 🦄" }, "2027")).rejects.toThrow(/1f984/);
  });

  test("D93 문자가 든 글은 그리지 않음", async () => {
    const result = loadNewYearResolution().results[0];
    if (!result) throw new Error("결과 없음");
    await expect(renderResolutionOg(result, "2027·목표")).rejects.toThrow(/D93/);
  });
});

describe("OG 이름 쪽지", () => {
  test("글 상자가 위 접착띠와 오른쪽 아래 말린 귀퉁이를 비킴(테두리 폭에 맞춰 늘린 크기)", () => {
    const scale = OG_NOTE.border / NOTE_PROP_BORDER;
    expect(OG_NOTE.textInset.top).toBeGreaterThanOrEqual(NOTE_STRIP * scale);
    // 글 줄은 쪽지 폭을 다 쓰므로 아래 여백이 귀퉁이 높이보다 커야 겹치지 않음
    expect(OG_NOTE.textInset.bottom).toBeGreaterThanOrEqual(NOTE_CURL * scale);
  });
});
