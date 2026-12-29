import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { checkSocialDist, requiredSocialFiles } from "../src/check/dist.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { TESTS as SOCIAL_TESTS } from "../src/tests/registry.ts";

const ORIGIN = "https://social.example";
const PNG_1200x630 = (() => {
  const bytes = new Uint8Array(24);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, 1200);
  view.setUint32(20, 630);
  return bytes;
})();

function fixture(files: Readonly<Record<string, string | Uint8Array>>): string {
  const dir = mkdtempSync(join(tmpdir(), "social-dist-"));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

const TESTS = [{ id: "new-year-hobby", resultIds: ["hiking"] }];
/** 글꼴: 첫 화면 글꼴 preload, 사이트 전체 글꼴, 첫 화면 글꼴(ASCII, 가운뎃점, 한글 음절), 크기를 맞춘 대체 글꼴, 글꼴 목록 변수(#1576). */
const FIRST_FONT = "/fonts/social-gaegu-700-first-abc.woff2";
const FONT_PRELOAD = `<link rel="preload" href="${FIRST_FONT}" as="font" type="font/woff2" crossorigin>`;
const SITE_FONT_FACE = '@font-face{font-family:"Gaegu";font-weight:700;src:url("/fonts/social-gaegu-700-abc.woff2") format("woff2")}';
const firstFontFace = (range: string) =>
  `@font-face{font-family:"Gaegu";font-style:normal;font-weight:700;font-display:fallback;src:url("${FIRST_FONT}") format("woff2");unicode-range:${range}}`;
const fontStyle = (range = "U+20-7E,U+B7,U+AC00-D7A3") =>
  `<style>${SITE_FONT_FACE}\n${firstFontFace(range)}\n@font-face{font-family:"Gaegu Fallback Apple";src:local("Apple SD Gothic Neo Bold")}\nhtml:root{--font-stack-gaegu:"Gaegu", "Gaegu Fallback Apple"}</style>`;
const FONT_STYLE = fontStyle();
const FONT_HEAD = `${FONT_PRELOAD}${FONT_STYLE}`;
const page = (body: string, og = "", fontHead = FONT_HEAD) => `<!doctype html><html><head>${fontHead}${og}</head><body>${body}</body></html>`;

function complete(): Record<string, string | Uint8Array> {
  const files: Record<string, string | Uint8Array> = {};
  for (const name of requiredSocialFiles(TESTS)) files[name] = name.endsWith(".html") ? page("ok") : PNG_1200x630;
  files["test/new-year-hobby/result/hiking/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/test/new-year-hobby/result/hiking/og.png">`);
  files["fonts/social-gaegu-700-abc.woff2"] = "woff2";
  files[FIRST_FONT.slice(1)] = "woff2";
  return files;
}

describe("checkSocialDist", () => {
  test("다 있으면 문제 없음", () => {
    expect(checkSocialDist(fixture(complete()), ORIGIN, TESTS)).toEqual([]);
  });

  test.each([
    ["문장 검토 도구", "review"],
    ["토스판 시험 화면", "toss"],
  ])("prod 빌드에 %s 있으면 문제(AQ2 E12, AQ8 E1), staging은 괜찮음", (name, folder) => {
    const files = complete();
    files[`${folder}/index.html`] = page("ok");
    const message = expect.stringMatching(new RegExp(`^prod 빌드에 ${name}[이가] 있음: ${folder}/$`)) as string;
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS, { prod: true })).toContain(message);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS, { prod: false })).not.toContain(message);
    expect(checkSocialDist(fixture(complete()), ORIGIN, TESTS, { prod: true })).toEqual([]);
  });

  test("결과 페이지와 OG 누락", () => {
    const files = complete();
    delete files["test/new-year-hobby/result/hiking/og.png"];
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toContain("파일 없음: test/new-year-hobby/result/hiking/og.png");
  });

  test("테스트마다 결과 페이지와 OG 누락을 각각 알림", () => {
    const two = [...TESTS, { id: "new-year-resolution", resultIds: ["body-proof"] }];
    const files: Record<string, string | Uint8Array> = {};
    for (const name of requiredSocialFiles(two)) files[name] = name.endsWith(".html") ? page("ok") : PNG_1200x630;
    files["test/new-year-hobby/result/hiking/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/test/new-year-hobby/result/hiking/og.png">`);
    files["test/new-year-resolution/result/body-proof/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/test/new-year-resolution/result/body-proof/og.png">`);
    files["fonts/social-gaegu-700-abc.woff2"] = "woff2";
    files[FIRST_FONT.slice(1)] = "woff2";
    expect(checkSocialDist(fixture(files), ORIGIN, two)).toEqual([]);
    delete files["test/new-year-resolution/result/body-proof/index.html"];
    delete files["test/new-year-hobby/result/hiking/og.png"];
    const problems = checkSocialDist(fixture(files), ORIGIN, two);
    expect(problems).toContain("파일 없음: test/new-year-resolution/result/body-proof/index.html");
    expect(problems).toContain("파일 없음: test/new-year-hobby/result/hiking/og.png");
    expect(problems).not.toContain("파일 없음: test/new-year-hobby/result/hiking/index.html");
  });

  test("D93, 깨진 링크, og:image 다름, OG 크기", () => {
    const files = complete();
    files["404.html"] = page('가·나 <a href="/nope/">x</a>');
    files["test/new-year-hobby/result/hiking/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/other.png">`);
    const wrongSize = PNG_1200x630.slice();
    new DataView(wrongSize.buffer).setUint32(20, 600);
    files["test/new-year-hobby/result/hiking/og.png"] = wrongSize;
    const problems = checkSocialDist(fixture(files), ORIGIN, TESTS);
    expect(problems.some((problem) => problem.startsWith('D93 "·": 404.html'))).toBe(true);
    expect(problems).toContain("깨진 링크: 404.html → /nope/");
    expect(problems.some((problem) => problem.startsWith("og:image가"))).toBe(true);
    expect(problems.some((problem) => problem.startsWith("깨진 링크") && problem.includes("other.png"))).toBe(true);
    expect(problems).toContain("OG 크기가 1200x630 아님: /test/new-year-hobby/result/hiking/og.png");
  });

  test("테스트 시작과 결과 페이지에 글꼴 preload가 없으면 문제(#1576)", () => {
    const files = complete();
    files["test/new-year-hobby/index.html"] = page("ok", "", FONT_STYLE);
    files["test/new-year-hobby/result/hiking/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/test/new-year-hobby/result/hiking/og.png">`, FONT_STYLE);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toEqual([
      "첫 화면 글꼴 preload가 없음: test/new-year-hobby/index.html",
      "첫 화면 글꼴 preload가 없음: test/new-year-hobby/result/hiking/index.html",
    ]);
  });

  test("글꼴 preload가 첫 화면 글꼴이 아니면 문제(#1576)", () => {
    const files = complete();
    files["test/new-year-hobby/index.html"] = page("ok", "", `<link rel="preload" href="/fonts/social-gaegu-700-abc.woff2" as="font" type="font/woff2" crossorigin>${FONT_STYLE}`);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toEqual(["글꼴 preload가 첫 화면 글꼴이 아님: test/new-year-hobby/index.html (/fonts/social-gaegu-700-abc.woff2)"]);
  });

  test("첫 화면 글꼴 범위가 본문에 보이는 글자를 덮지 않으면 문제, 숨은 글과 head는 보지 않음(#1576)", () => {
    const files = complete();
    files["test/new-year-hobby/index.html"] = page('<h1>가 나</h1><div hidden>다</div>', "", `<title>라</title>${FONT_PRELOAD}${fontStyle("U+20,U+AC00")}`);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toEqual(["첫 화면 글꼴이 보이는 글자를 덮지 않음: test/new-year-hobby/index.html (Gaegu 700: 나)"]);
  });

  test("스타일 파일이 쓰는 --font-stack-* 변수가 페이지에 없으면 문제(#1576)", () => {
    const files = complete();
    files["_astro/resolution.css"] = ".resolution{--hand:var(--font-stack-gaegu), cursive;--body:var(--font-stack-gowun-dodum), sans-serif}";
    files["404.html"] = page("ok", '<link rel="stylesheet" href="/_astro/resolution.css">');
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toEqual(["글꼴 목록 변수가 정의되지 않음: 404.html (--font-stack-gowun-dodum)"]);
  });

  test("잘린 PNG", () => {
    const files = complete();
    files["test/new-year-hobby/result/hiking/og.png"] = PNG_1200x630.slice(0, 16);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toContain("PNG가 아님: /test/new-year-hobby/result/hiking/og.png");
  });
});

describe("registry의 테스트를 빌드 검사가 돎", () => {
  test("신년 취미, 신년 목표와 각 v2(결과 49개씩) 결과 페이지와 OG를 모두 요구함", () => {
    const ids = ["new-year-hobby", "new-year-hobby-v2", "new-year-resolution", "new-year-resolution-v2"];
    expect(SOCIAL_TESTS.map((test) => test.id)).toEqual(ids);
    const required = requiredSocialFiles(SOCIAL_TESTS);
    for (const testId of ids) {
      const socialTest = SOCIAL_TESTS.find((test) => test.id === testId);
      expect(socialTest?.resultIds).toHaveLength(49);
      for (const id of socialTest?.resultIds ?? []) {
        expect(required).toContain(`test/${testId}/result/${id}/index.html`);
        expect(required).toContain(`test/${testId}/result/${id}/og.png`);
      }
    }
  });
});

describe("결과 페이지에 내 결과 전용 글이 섞이지 않음", () => {
  const PRIVATE = [{ id: "new-year-resolution", resultIds: ["body-proof"], privateTexts: ["둘이 같이 하면 더 오래 가요"] }];

  function resolutionFiles(body: string): Record<string, string | Uint8Array> {
    const files: Record<string, string | Uint8Array> = {};
    for (const name of requiredSocialFiles(PRIVATE)) files[name] = name.endsWith(".html") ? page("ok") : PNG_1200x630;
    files["test/new-year-resolution/result/body-proof/index.html"] = page(body, `<meta property="og:image" content="${ORIGIN}/test/new-year-resolution/result/body-proof/og.png">`);
    files["fonts/social-gaegu-700-abc.woff2"] = "woff2";
    files[FIRST_FONT.slice(1)] = "woff2";
    return files;
  }

  test("보이는 글에 있으면 알림", () => {
    expect(checkSocialDist(fixture(resolutionFiles("<p>둘이 같이 하면 더 오래 가요</p>")), ORIGIN, PRIVATE)).toContain(
      "내 결과 전용 글이 정적 HTML에 있음: test/new-year-resolution/result/body-proof/index.html (둘이 같이 하면 더 오래 가요)",
    );
  });

  test("브라우저 데이터(script JSON) 안은 괜찮음", () => {
    const body = `<p>ok</p><script type="application/json">{"weave":"둘이 같이 하면 더 오래 가요"}</script>`;
    expect(checkSocialDist(fixture(resolutionFiles(body)), ORIGIN, PRIVATE)).toEqual([]);
  });

  test("registry의 신년 목표 전용 글에 생성물의 내 결과 문장은 있고 공개 글(결과 이름, 장면, 1월 첫 주, 방식 설명)은 없음", () => {
    const privateTexts = new Set(SOCIAL_TESTS.find((test) => test.id === "new-year-resolution")?.privateTexts);
    // 아래 리터럴이 생성물과 어긋나 조용히 통과하지 않도록 먼저 생성물에 있는지 봅니다.
    const content = loadNewYearResolution();
    const bodyProof = content.results.find((result) => result.id === "body-proof");
    expect(content.weave["body|money"]).toBe("걸어서 출근한 날은 아낀 버스비를 적금 통장에 넣기");
    expect([content.questions[0]?.text, content.questions[0]?.options[0]]).toEqual(["편의점 문 앞에서 비가 갑자기 쏟아지는데 우산이 없다", "비닐우산 하나 사서 쓰고 간다"]);
    expect([bodyProof?.name, bodyProof?.scene, bodyProof?.first]).toEqual(["바디프로필 찍기", "프로필 사진 바꾸자마자 쏟아진 \"🔥\"", "오늘부터 눈바디 사진 기록 시작하기"]);
    expect(content.ways.find((way) => way.id === "proof")?.style).toBe("남에게 보여줄 때 더 꾸준해지는 사람이에요. 오늘 올린 사진 한 장이 내일도 하게 만드는 약속이 돼요.");
    // 생성물(writing social/new-year-resolution/ko.json)의 같이 하기 줄 body|money와 1번 문항, 그 첫 선택지
    for (const text of ["걸어서 출근한 날은 아낀 버스비를 적금 통장에 넣기", "편의점 문 앞에서 비가 갑자기 쏟아지는데 우산이 없다", "비닐우산 하나 사서 쓰고 간다"]) {
      expect(privateTexts.has(text), text).toBe(true);
    }
    // body-proof 결과와 인증러 방식: 정적 HTML에 그대로 나가야 하는 글
    for (const text of [
      "바디프로필 찍기",
      "프로필 사진 바꾸자마자 쏟아진 \"🔥\"",
      "오늘부터 눈바디 사진 기록 시작하기",
      "남에게 보여줄 때 더 꾸준해지는 사람이에요. 오늘 올린 사진 한 장이 내일도 하게 만드는 약속이 돼요.",
    ]) {
      expect(privateTexts.has(text), text).toBe(false);
    }
  });
});
