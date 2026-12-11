import { describe, expect, it } from "vitest";
import { artifactPath, BASE_PERSIST, jsImports, publishBatches, referencedAssets, relativeRoot, renameReferences, rewriteCss, rewriteHtml } from "../src/review/artifact.ts";

describe("artifact 빌드 변환", () => {
  it("파일 경로에서 뿌리로 가는 상대 주소", () => {
    expect(relativeRoot("index.html")).toBe("./");
    expect(relativeRoot("review/index.html")).toBe("../");
    expect(relativeRoot("test/new-year-hobby-v2/result/hiking/index.html")).toBe("../../../../");
  });

  it("HTML 안 사이트 주소는 뿌리 기준으로, 바깥 주소는 그대로, 머리 맨 앞에 base", () => {
    const html =
      '<html><head><link href="/_astro/a.css"><meta property="og:image" content="http://x/test/a/og.png"></head>' +
      '<body style="background:url(/_astro/p.webp)"><a href="/test/a/">t</a><script type="application/json">{"path":"/test/a/","image":"/_astro/b.webp"}</script>' +
      '<a href="/v1/x">api</a><img src="/favicon.ico"></body></html>';
    const out = rewriteHtml(html, "review/a/index.html");
    expect(out).toContain('href="_astro/a.css"');
    expect(out).toContain("content=\"http://x/test/a/og.png\"");
    expect(out).toContain("url(_astro/p.webp)");
    expect(out).toContain('href="test/a/"');
    expect(out).toContain('{"path":"test/a/","image":"_astro/b.webp"}');
    expect(out).toContain('href="/v1/x"');
    expect(out).toContain('src="favicon.ico"');
    expect(out.startsWith(`<html><head><base href="../../" data-astro-transition-persist="${BASE_PERSIST}"><script>`)).toBe(true);
  });

  it("머리에 덧붙일 태그는 base 스크립트 뒤", () => {
    const out = rewriteHtml("<head lang=ko></head>", "index.html", '<meta name="x">');
    expect(out).toMatch(/^<head lang=ko><base href="\.\/"[^>]*><script>.*<\/script><meta name="x"><\/head>$/);
  });

  it("머리가 없거나 이미 base가 있으면 멈춤", () => {
    expect(() => rewriteHtml("<body></body>", "index.html")).toThrow("<head> 없음");
    expect(() => rewriteHtml('<head><base href="/"></head>', "index.html")).toThrow("이미 <base>");
  });

  it("첫 화면 글꼴 부분 집합은 빼고 전체 글꼴은 남김", () => {
    const html =
      '<head><link rel="preload" href="/fonts/p-400-first-ab12.woff2" as="font" crossorigin><link rel="preload" href="/fonts/p-400-cd34.woff2" as="font">' +
      '<style>@font-face{font-family:"P";src:url("/fonts/p-400-first-ab12.woff2") format("woff2");unicode-range:U+20}@font-face{font-family:"P";src:url("/fonts/p-400-cd34.woff2")}</style></head>';
    const out = rewriteHtml(html, "index.html");
    expect(out).not.toContain("first");
    expect(out).toContain('<link rel="preload" href="fonts/p-400-cd34.woff2" as="font">');
    expect(out).toContain('@font-face{font-family:"P";src:url("fonts/p-400-cd34.woff2")}');
  });

  it("CSS 안 주소는 그 파일(_astro/) 기준", () => {
    expect(rewriteCss("a{background:url(/_astro/p.webp)}b{src:url('/fonts/f.woff2')}")).toBe("a{background:url(./p.webp)}b{src:url('../fonts/f.woff2')}");
  });

  it("가리키는 자산과 JS 상대 import", () => {
    expect(referencedAssets('<link href="_astro/a.css"><x src="fonts/f-1.woff2"> my_astro/no.js').sort()).toEqual(["_astro/a.css", "fonts/f-1.woff2"]);
    expect(jsImports('import{a}from"./x.BmA-1.js";import("./y.js");"../z.js"')).toEqual(["_astro/x.BmA-1.js", "_astro/y.js"]);
  });

  it("artifact 서버가 막는 _ 이름을 바꿈", () => {
    expect(artifactPath("_astro/a.js")).toBe("assets/a.js");
    expect(artifactPath("_astro/_...slug_.x.js")).toBe("assets/x-slug_.x.js");
    expect(artifactPath("test/a/index.html")).toBe("test/a/index.html");
    const renamed = new Map([["_...slug_.x.js", "x-slug_.x.js"]]);
    expect(renameReferences('<script src="_astro/_...slug_.x.js"></script><img src="_astro/p.webp">', renamed)).toBe('<script src="assets/x-slug_.x.js"></script><img src="assets/p.webp">');
    expect(renameReferences('import"./_...slug_.x.js"', renamed)).toBe('import"./x-slug_.x.js"');
  });

  it("게시 묶음은 크기대로 나누고 index.html을 첫 묶음 맨 앞에", () => {
    const files = ["b", "index.html", "a", "c"].map((as) => ({ as }));
    expect(publishBatches(files, 3).map((batch) => batch.map((file) => file.as))).toEqual([["index.html", "a", "b"], ["c"]]);
  });
});
