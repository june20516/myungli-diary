import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { parse, type HTMLElement } from "node-html-parser";
import { describe, expect, test } from "vitest";
import PageFoot from "../src/components/PageFoot.astro";
import { LANGS } from "../src/config/lang.ts";
import type { Release } from "../src/config/site.ts";
import { loadCopy, type Copy } from "../src/copy/load.ts";
import { TRADEMARK_SLOT, trademarkLine } from "../src/copy/trademark.ts";

async function render(copy: Copy, release: Release) {
  const container = await AstroContainer.create();
  return parse(await container.renderToString(PageFoot, { props: { lang: copy.lang, copy, release } }));
}

describe("PageFoot 상표 고지 줄", () => {
  test.each(LANGS)("출시 전 %s: 상표 고지 줄 없음(원고에 있어도)", async (lang) => {
    const root = await render(loadCopy(lang), "soon");
    expect(root.querySelectorAll("[data-trademark]")).toHaveLength(0);
  });

  test.each(LANGS)("출시 뒤 %s: 링크 묶음 아래에 원고의 상표 고지 한 줄", async (lang) => {
    const copy = loadCopy(lang);
    const root = await render(copy, "live");
    const lines = root.querySelectorAll("footer > [data-trademark]");
    expect(lines.map((line: HTMLElement) => line.text)).toEqual([copy.text(TRADEMARK_SLOT)]);
    expect(root.querySelector("footer .foot + [data-trademark]")).not.toBeNull();
  });

  test("trademarkLine은 출시 뒤에만 원고 문장을 냄", () => {
    const copy = loadCopy("ja");
    expect(trademarkLine(copy, "live")).toBe(copy.text(TRADEMARK_SLOT));
    expect(trademarkLine(copy, "soon")).toBeUndefined();
  });
});
