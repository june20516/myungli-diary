import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { parse, type HTMLElement } from "node-html-parser";
import { describe, expect, test } from "vitest";
import PageFoot from "../src/components/PageFoot.astro";
import { LANGS, type Lang } from "../src/config/lang.ts";
import type { Release } from "../src/config/site.ts";
import { loadCopy, type Copy } from "../src/copy/load.ts";
import { TRADEMARK_SLOT, trademarkLine } from "../src/copy/trademark.ts";

const TRADEMARK = "App Store는 Apple Inc.의 상표입니다.";

/** writing #1556 원고가 병합된 뒤처럼 상표 고지 슬롯이 있는 원고. */
function withTrademark(lang: Lang): Copy {
  const copy = loadCopy(lang);
  return { ...copy, optionalText: (slotId) => (slotId === TRADEMARK_SLOT ? TRADEMARK : copy.optionalText(slotId)) };
}

async function render(copy: Copy, release: Release) {
  const container = await AstroContainer.create();
  return parse(await container.renderToString(PageFoot, { props: { lang: copy.lang, copy, release } }));
}

describe("PageFoot 상표 고지 줄", () => {
  test.each(LANGS)("출시 전 %s: 상표 고지 줄 없음(원고에 있어도)", async (lang) => {
    const root = await render(withTrademark(lang), "soon");
    expect(root.querySelectorAll("[data-trademark]")).toHaveLength(0);
  });

  test.each(LANGS)("출시 뒤 %s: 링크 묶음 아래에 상표 고지 한 줄", async (lang) => {
    const root = await render(withTrademark(lang), "live");
    const lines = root.querySelectorAll("footer > [data-trademark]");
    expect(lines.map((line: HTMLElement) => line.text)).toEqual([TRADEMARK]);
    expect(root.querySelector("footer .foot + [data-trademark]")).not.toBeNull();
  });

  test("지금 원고(상표 슬롯이 아직 없음)로도 출시 전 렌더는 그대로", async () => {
    expect(loadCopy("ko").optionalText(TRADEMARK_SLOT)).toBeUndefined();
    const root = await render(loadCopy("ko"), "soon");
    expect(root.querySelectorAll("[data-trademark]")).toHaveLength(0);
  });

  test("출시 뒤인데 원고에 상표 고지가 없으면 빌드를 멈춤", () => {
    const copy: Pick<Copy, "lang" | "optionalText"> = { lang: "ja", optionalText: () => undefined };
    expect(() => trademarkLine(copy, "live")).toThrow(/web-landing\.footer\.trademark.*ja/);
    expect(trademarkLine(copy, "soon")).toBeUndefined();
  });
});
