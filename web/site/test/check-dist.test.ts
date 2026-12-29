import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { checkDist } from "../src/check/dist.ts";
import { SITE_SETTINGS, type Release, type SiteSettings } from "../src/config/site.ts";

const ORIGIN = "https://staging.myungli-diary.app";

function shotImages(scenes: readonly string[] = ["evidence", "today", "calendar"], emptyAlt: readonly string[] = []): string {
  return scenes.map((scene) => `<img src="/ko/og.png" alt="${emptyAlt.includes(scene) ? "" : `${scene} 화면`}" data-scene="${scene}">`).join("");
}

const SHOTS = shotImages();

/** 언어 페이지 머리의 글꼴: 첫 화면 글꼴 preload, 웹 글꼴, 크기를 맞춘 대체 글꼴(#1576). */
const FONT_PRELOAD = '<link rel="preload" href="/fonts/ko-pretendard-400-abc.woff2" as="font" type="font/woff2" crossorigin>';
const FONT_STYLE =
  '<style>@font-face{font-family:"Pretendard";font-weight:400;src:url("/fonts/ko-pretendard-400-abc.woff2") format("woff2")}\n@font-face{font-family:"Pretendard Fallback Apple";src:local("Apple SD Gothic Neo Regular")}</style>';
const FONT_HEAD = `${FONT_PRELOAD}${FONT_STYLE}`;

function page(lang: string, body: string, ogImage = `${ORIGIN}/${lang}/og.png`, shots = SHOTS, fontHead = FONT_HEAD): string {
  return `<!doctype html><html lang="${lang}"><head>${fontHead}<title>제목</title><meta property="og:image" content="${ogImage}"><link rel="canonical" href="${ORIGIN}/${lang}/"></head><body>${body}${shots}<a href="/ko/">ko</a><a href="https://example.com/x">밖</a></body></html>`;
}

function notFoundPage(lang: string): string {
  return `<!doctype html><html lang="${lang}"><head><title>없음</title></head><body><h1>없음</h1><a href="/${lang}/">첫 화면</a></body></html>`;
}

const SETTINGS_JSON = '{"release":"soon","stores":{"apple":"","google":""},"appStoreProviderToken":""}';

function getPage({ robots = "noindex", refresh = "0; url=/", head = "", body = "" } = {}): string {
  return `<!doctype html><html lang="en"><head><meta name="robots" content="${robots}"><noscript><meta http-equiv="refresh" content="${refresh}"></noscript><script type="application/json" id="get-settings">${SETTINGS_JSON}</script>${head}</head><body><script type="module">location.replace("/");</script>${body}</body></html>`;
}

/** 출시 뒤 언어 페이지마다 있어야 하는 상표 고지 줄. */
const TRADEMARK = '<p class="trademark" data-trademark>상표 고지</p>';

function legalPage(body = "<h1>문서</h1>"): string {
  return `<!doctype html><html><head><title>문서</title></head><body><main>${body}</main></body></html>`;
}

const LEGAL_ENTRY = legalPage('<h1>Document</h1><a hreflang="ko" href="/ko/">ko</a><a hreflang="en" href="/en/">en</a><a hreflang="ja" href="/ja/">ja</a>');

/** 정상 산출물. 출시 뒤(release live)면 언어 페이지마다 상표 고지 줄이 있습니다. */
function makeDist(overrides: Record<string, string | null> = {}, release: Release = SITE_SETTINGS.release): string {
  const foot = release === "live" ? TRADEMARK : "";
  const dir = mkdtempSync(join(tmpdir(), "dist-"));
  const files: Record<string, string | null> = {
    "index.html": page("en", "<p>언어 고르기</p>"),
    "app-ads.txt": "google.com, pub-1, DIRECT, f08c47fec0942fa0\n",
    "favicon.ico": "ico",
    "apple-touch-icon.png": "png",
    "icon-192.png": "png",
    "ko/index.html": page("ko", `<p>본문</p>${foot}`),
    "en/index.html": page("en", `<p>body</p>${foot}`),
    "ja/index.html": page("ja", `<p>本文</p>${foot}`),
    "ko/og.png": "png",
    "en/og.png": "png",
    "ja/og.png": "png",
    "404.html": notFoundPage("en"),
    "i18n/ko_ALL/404.html": notFoundPage("ko"),
    "i18n/en_ALL/404.html": notFoundPage("en"),
    "i18n/ja_ALL/404.html": notFoundPage("ja"),
    "get/index.html": getPage(),
    ...Object.fromEntries(["legal/terms", "legal/privacy", "support"].flatMap((path) => [
      [`${path}/index.html`, LEGAL_ENTRY],
      ...["ko", "en", "ja"].map((lang) => [`${lang}/${path}/index.html`, legalPage()]),
    ])),
    "fonts/ko-pretendard-400-abc.woff2": "woff2",
    ...overrides,
  };
  for (const [name, content] of Object.entries(files)) {
    if (content === null) continue;
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  return dir;
}

describe("checkDist", () => {
  test("정상이면 문제 없음", () => {
    const dir = makeDist();
    expect(checkDist(dir, ORIGIN)).toEqual([]);
    rmSync(dir, { recursive: true });
  });

  test.each([
    ["페이지 없음", "ja/support/index.html", null, "파일 없음: ja/support/index.html"],
    ["언어 없는 주소 없음", "legal/terms/index.html", null, "파일 없음: legal/terms/index.html"],
    ["빈자리 표기", "ko/legal/terms/index.html", legalPage("<h1>약관</h1><p>{{business.name}}</p>"), "빈자리 표기가 남아 있음: ko/legal/terms/index.html"],
    ["대상 없는 # 링크", "ko/legal/privacy/index.html", legalPage('<h1>방침</h1><a href="#none">칸</a>'), "문서 안 링크의 대상이 없음: ko/legal/privacy/index.html (#none)"],
    ["제목 없음", "en/support/index.html", legalPage("<p>x</p>"), "제목이 없음: en/support/index.html"],
    ["스크립트", "en/support/index.html", legalPage("<h1>x</h1><script>1</script>"), "스크립트가 있음: en/support/index.html"],
    ["언어 링크 빠짐", "support/index.html", legalPage("<h1>x</h1>"), "언어 링크가 3개 아님: support/index.html (0개)"],
  ])("법적 문서와 지원: %s", (_name, file, content, problem) => {
    expect(checkDist(makeDist({ [file]: content }), ORIGIN)).toContain(problem);
  });

  test("언어 OG 이미지가 없으면 문제", () => {
    expect(checkDist(makeDist({ "ja/og.png": null }), ORIGIN)).toContain("파일 없음: ja/og.png");
  });

  test("파비콘이 없으면 문제", () => {
    expect(checkDist(makeDist({ "favicon.ico": null }), ORIGIN)).toContain("파일 없음: favicon.ico");
  });

  test("언어별 404가 없으면 문제", () => {
    expect(checkDist(makeDist({ "i18n/ja_ALL/404.html": null }), ORIGIN)).toContain("파일 없음: i18n/ja_ALL/404.html");
  });

  test("본문 가운뎃점은 D93 문제", () => {
    const problems = checkDist(makeDist({ "ko/index.html": page("ko", "<p>일진·기록</p>") }), ORIGIN);
    expect(problems.some((problem) => problem.includes("D93") && problem.includes("ko/index.html") && problem.includes("·"))).toBe(true);
  });

  test("속성 글(alt, aria-label)의 긴 대시도 D93 문제", () => {
    const problems = checkDist(makeDist({ "en/index.html": page("en", '<img src="/en/og.png" alt="a—b">') }), ORIGIN);
    expect(problems.some((problem) => problem.includes("D93") && problem.includes("—"))).toBe(true);
  });

  test("스크립트와 스타일 안의 글자는 보지 않음", () => {
    const problems = checkDist(makeDist({ "en/index.html": page("en", `<script>const a = '·';</script><style>/* — */</style>${TRADEMARK}`) }), ORIGIN);
    expect(problems).toEqual([]);
  });

  test("noscript 안의 글은 보이므로 D93 검사", () => {
    const problems = checkDist(makeDist({ "en/index.html": page("en", "<noscript>a·b</noscript>") }), ORIGIN);
    expect(problems.some((problem) => problem.includes("D93"))).toBe(true);
  });

  test("HTML 엔티티로 쓴 가운뎃점도 D93 문제", () => {
    const problems = checkDist(makeDist({ "en/index.html": page("en", "<p>a&middot;b</p>") }), ORIGIN);
    expect(problems.some((problem) => problem.includes("D93"))).toBe(true);
  });

  test("깨진 내부 링크는 문제", () => {
    expect(checkDist(makeDist({ "ko/index.html": page("ko", '<a href="/ko/missing/">x</a>') }), ORIGIN)).toContain("깨진 링크: ko/index.html → /ko/missing/");
  });

  test("og:image가 상대 주소면 문제", () => {
    expect(checkDist(makeDist({ "ko/index.html": page("ko", "", "/ko/og.png") }), ORIGIN)).toContain(`og:image가 ${ORIGIN}/ko/og.png 아님: ko/index.html (/ko/og.png)`);
  });

  test("@font-face 글꼴 파일이 없으면 깨진 링크", () => {
    const style = '<style>@font-face{font-family:"Pretendard";src:url("/fonts/ko-missing.woff2") format("woff2")}</style>';
    expect(checkDist(makeDist({ "ko/index.html": page("ko", style) }), ORIGIN)).toContain("깨진 링크: ko/index.html → /fonts/ko-missing.woff2");
  });

  test("@font-face 글꼴 파일이 있으면 문제 없음", () => {
    const style = '<style>@font-face{font-family:"Pretendard";src:url("/fonts/a.woff2") format("woff2")}</style>';
    expect(checkDist(makeDist({ "ko/index.html": page("ko", `${style}${TRADEMARK}`), "fonts/a.woff2": "woff2" }), ORIGIN)).toEqual([]);
  });

  describe("글꼴 preload와 대체 글꼴(#1576)", () => {
    const withHead = (fontHead: string, extra: Record<string, string | null> = {}) => checkDist(makeDist({ "ko/index.html": page("ko", TRADEMARK, undefined, SHOTS, fontHead), ...extra }), ORIGIN);

    test("언어 페이지에 글꼴 preload가 없으면 문제", () => {
      expect(withHead(FONT_STYLE)).toEqual(["첫 화면 글꼴 preload가 없음: ko/index.html"]);
    });

    test("preload에 crossorigin이 없으면 문제", () => {
      expect(withHead(`${FONT_PRELOAD.replace(" crossorigin", "")}${FONT_STYLE}`)).toEqual([
        '글꼴 preload에 type="font/woff2"나 crossorigin이 없음: ko/index.html (/fonts/ko-pretendard-400-abc.woff2)',
      ]);
    });

    test("preload한 woff2가 dist에 없으면 문제", () => {
      expect(withHead(FONT_HEAD, { "fonts/ko-pretendard-400-abc.woff2": null })).toContain("글꼴 preload가 있는 woff2를 가리키지 않음: ko/index.html (/fonts/ko-pretendard-400-abc.woff2)");
    });

    test("이 페이지 @font-face가 쓰지 않는 파일을 preload하면 문제", () => {
      const other = '<link rel="preload" href="/fonts/other.woff2" as="font" type="font/woff2" crossorigin>';
      expect(withHead(`${FONT_HEAD}${other}`, { "fonts/other.woff2": "woff2" })).toEqual(["글꼴 preload가 이 페이지 @font-face에 없는 파일: ko/index.html (/fonts/other.woff2)"]);
    });

    test("preload가 스타일 파일 link보다 뒤면 문제", () => {
      const stylesheet = '<link rel="stylesheet" href="/_astro/a.css">';
      expect(withHead(`${stylesheet}${FONT_HEAD}`, { "_astro/a.css": "p{}" })).toEqual(["글꼴 preload가 스타일 파일 link보다 뒤: ko/index.html (/fonts/ko-pretendard-400-abc.woff2)"]);
    });

    test("웹 글꼴에 대체 글꼴이 없으면 문제", () => {
      const style = '<style>@font-face{font-family:"Pretendard";font-weight:400;src:url("/fonts/ko-pretendard-400-abc.woff2") format("woff2")}</style>';
      expect(withHead(`${FONT_PRELOAD}${style}`)).toEqual(["대체 글꼴이 없음: ko/index.html (Pretendard)"]);
    });
  });

  test("srcset의 깨진 주소도 문제", () => {
    const picture = '<picture><source srcset="/missing-dark.svg" media="(prefers-color-scheme: dark)"><img src="/ko/og.png" alt="명리일기"></picture>';
    expect(checkDist(makeDist({ "ko/index.html": page("ko", picture) }), ORIGIN)).toContain("깨진 링크: ko/index.html → /missing-dark.svg");
  });

  test("언어 페이지에 화면 사진이 세 장이 아니면 문제", () => {
    expect(checkDist(makeDist({ "ja/index.html": page("ja", "", undefined, shotImages(["evidence", "today"])) }), ORIGIN)).toContain("화면 사진이 3장 아님: ja/index.html (2장)");
  });

  test("화면 사진 alt가 비면 문제", () => {
    expect(checkDist(makeDist({ "en/index.html": page("en", "", undefined, shotImages(undefined, ["today"])) }), ORIGIN)).toContain("화면 사진 alt가 비어 있음: en/index.html (today)");
  });

  describe("출시 상태", () => {
    const LIVE: SiteSettings = { ...SITE_SETTINGS, release: "live" };
    const SOON: SiteSettings = { ...SITE_SETTINGS, release: "soon" };
    const trademark = '<p class="trademark" data-trademark>상표 고지</p>';
    const liveDist = () =>
      makeDist(Object.fromEntries(["ko", "en", "ja"].map((lang) => [`${lang}/index.html`, page(lang, `<a href="${SITE_SETTINGS.stores.apple}">배지</a>${trademark}`)])));

    test("지금 설정은 출시 뒤이고 두 스토어 주소가 들어 있음", () => {
      expect(SITE_SETTINGS.release).toBe("live");
      expect(SITE_SETTINGS.stores.apple).not.toBe("");
      expect(SITE_SETTINGS.stores.google).not.toBe("");
    });

    test.each(["apple", "google"] as const)("출시 전에 HTML에 %s 스토어 주소가 있으면 문제", (store) => {
      const url = SITE_SETTINGS.stores[store];
      const problems = checkDist(makeDist({ "ko/index.html": page("ko", `<script>const a = "${url}";</script>`) }, "soon"), ORIGIN, SOON);
      expect(problems).toContain(`출시 전인데 스토어 값이 있음: ko/index.html (${url})`);
    });

    test("출시 전에 JS 묶음에 스토어 주소가 있으면 문제", () => {
      const url = SITE_SETTINGS.stores.google;
      const problems = checkDist(makeDist({ "_astro/get.abc.js": `location.replace("${url}")` }, "soon"), ORIGIN, SOON);
      expect(problems).toEqual([`출시 전인데 스토어 값이 있음: _astro/get.abc.js (${url})`]);
    });

    test("출시 전에 JSON에 provider token이 있으면 문제", () => {
      const token = SITE_SETTINGS.appStoreProviderToken;
      const problems = checkDist(makeDist({ "data/settings.json": `{"appStoreProviderToken":"${token}"}` }, "soon"), ORIGIN, SOON);
      expect(problems).toEqual([`출시 전인데 스토어 값이 있음: data/settings.json (${token})`]);
    });

    test("출시 전에도 HTML, JS, JSON이 아닌 파일은 보지 않음", () => {
      expect(checkDist(makeDist({ "notes.txt": SITE_SETTINGS.stores.apple }, "soon"), ORIGIN, SOON)).toEqual([]);
    });

    test("출시 뒤에는 JS에 스토어 주소와 token이 있어도 됨", () => {
      const dir = liveDist();
      writeFileSync(join(dir, "get.js"), `"${SITE_SETTINGS.stores.apple}?pt=${SITE_SETTINGS.appStoreProviderToken}"`);
      expect(checkDist(dir, ORIGIN, LIVE)).toEqual([]);
    });

    test("출시 전에 상표 고지 줄이 있으면 문제", () => {
      expect(checkDist(makeDist({ "en/index.html": page("en", trademark) }, "soon"), ORIGIN, SOON)).toContain("출시 전인데 상표 고지 줄이 있음: en/index.html");
    });

    test("출시 뒤에는 스토어 주소와 언어 페이지마다 상표 고지 줄", () => {
      expect(checkDist(liveDist(), ORIGIN, LIVE)).toEqual([]);
    });

    test("출시 뒤인데 언어 페이지에 상표 고지 줄이 없으면 문제", () => {
      const dir = liveDist();
      writeFileSync(join(dir, "ja/index.html"), page("ja", ""));
      expect(checkDist(dir, ORIGIN, LIVE)).toEqual(["출시 뒤인데 상표 고지 줄이 하나가 아님: ja/index.html"]);
    });
  });

  describe("앱 받기 /get", () => {
    test("없으면 문제", () => {
      expect(checkDist(makeDist({ "get/index.html": null }), ORIGIN)).toContain("파일 없음: get/index.html");
    });

    test("noindex가 없으면 문제", () => {
      expect(checkDist(makeDist({ "get/index.html": getPage({ robots: "index" }) }), ORIGIN)).toContain("noindex가 없음: get/index.html");
    });

    test("스크립트가 꺼졌을 때 랜딩이 아닌 곳으로 가면 문제", () => {
      expect(checkDist(makeDist({ "get/index.html": getPage({ refresh: "0; url=/ko/" }) }), ORIGIN)).toContain("스크립트가 꺼졌을 때 랜딩으로 가지 않음: get/index.html (0; url=/ko/)");
    });

    test("제목이나 본문 글이 있으면 문제", () => {
      expect(checkDist(makeDist({ "get/index.html": getPage({ head: "<title>앱 받기</title>" }) }), ORIGIN)).toContain("보이는 글이 있음: get/index.html");
      expect(checkDist(makeDist({ "get/index.html": getPage({ body: "<p>잠시만요</p>" }) }), ORIGIN)).toContain("보이는 글이 있음: get/index.html");
    });
  });
});
