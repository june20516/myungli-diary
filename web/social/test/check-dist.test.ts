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
const page = (body: string, og = "") => `<!doctype html><html><head>${og}</head><body>${body}</body></html>`;

function complete(): Record<string, string | Uint8Array> {
  const files: Record<string, string | Uint8Array> = {};
  for (const name of requiredSocialFiles(TESTS)) files[name] = name.endsWith(".html") ? page("ok") : PNG_1200x630;
  files["test/new-year-hobby/result/hiking/index.html"] = page("ok", `<meta property="og:image" content="${ORIGIN}/test/new-year-hobby/result/hiking/og.png">`);
  return files;
}

describe("checkSocialDist", () => {
  test("다 있으면 문제 없음", () => {
    expect(checkSocialDist(fixture(complete()), ORIGIN, TESTS)).toEqual([]);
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

  test("잘린 PNG", () => {
    const files = complete();
    files["test/new-year-hobby/result/hiking/og.png"] = PNG_1200x630.slice(0, 16);
    expect(checkSocialDist(fixture(files), ORIGIN, TESTS)).toContain("PNG가 아님: /test/new-year-hobby/result/hiking/og.png");
  });
});

describe("registry의 테스트를 빌드 검사가 돎", () => {
  test("신년 취미와 신년 목표(결과 49개) 결과 페이지와 OG를 모두 요구함", () => {
    expect(SOCIAL_TESTS.map((test) => test.id)).toEqual(["new-year-hobby", "new-year-resolution"]);
    const resolution = SOCIAL_TESTS.find((test) => test.id === "new-year-resolution");
    expect(resolution?.resultIds).toHaveLength(49);
    const required = requiredSocialFiles(SOCIAL_TESTS);
    for (const id of resolution?.resultIds ?? []) {
      expect(required).toContain(`test/new-year-resolution/result/${id}/index.html`);
      expect(required).toContain(`test/new-year-resolution/result/${id}/og.png`);
    }
  });
});

describe("결과 페이지에 내 결과 전용 글이 섞이지 않음", () => {
  const PRIVATE = [{ id: "new-year-resolution", resultIds: ["body-proof"], privateTexts: ["둘이 같이 하면 더 오래 가요"] }];

  function resolutionFiles(body: string): Record<string, string | Uint8Array> {
    const files: Record<string, string | Uint8Array> = {};
    for (const name of requiredSocialFiles(PRIVATE)) files[name] = name.endsWith(".html") ? page("ok") : PNG_1200x630;
    files["test/new-year-resolution/result/body-proof/index.html"] = page(body, `<meta property="og:image" content="${ORIGIN}/test/new-year-resolution/result/body-proof/og.png">`);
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

  test("registry의 신년 목표는 같이 하기 줄, 축하 줄, 정미년 풀이, 문항과 선택지를 전용 글로 둠", () => {
    const content = loadNewYearResolution();
    const resolution = SOCIAL_TESTS.find((test) => test.id === "new-year-resolution");
    const privateTexts = new Set(resolution?.privateTexts);
    const expected = [
      ...Object.values(content.weave),
      ...Object.values(content.match),
      ...Object.values(content.year).map((line) => line.text),
      ...content.questions.flatMap((question) => [question.text, ...question.options]),
    ];
    expect(expected.every((text) => privateTexts.has(text))).toBe(true);
  });
});
