// 문장 검토 도구를 claude.ai artifact로 게시할 폴더를 만듭니다(#1622). `pnpm --filter social build:review-artifact`.
// astro build(검토 도구가 있는 staging, 로컬 빌드) 뒤에 돌고, 검토 도구와 v2 두 퀴즈의 모든 페이지와 그 자산만 골라
// 주소를 상대 주소로 바꿔 web/.local/review-artifact/에 둡니다. 게시 묶음은 publish-batches.json(절차 web/docs/review-artifact.md).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { artifactPath, jsImports, publishBatches, referencedAssets, renameReferences, rewriteCss, rewriteHtml } from "../src/review/artifact.ts";
import { REVIEW_TEST_IDS } from "../src/review/plan.ts";

const distDir = fileURLToPath(new URL("../dist/", import.meta.url));
const outDir = fileURLToPath(new URL("../../.local/review-artifact/", import.meta.url));
const ICONS = ["favicon.ico", "icon-192.png", "apple-touch-icon.png"];

/** artifact 첫 화면(검토 도구 목록)의 검색 설명(artifact 규칙: 새 페이지마다 claude:search). */
const SEARCH_META =
  '<meta name="claude:search" content="명리일기 셀프 테스트 v2 두 퀴즈의 화면 문장을 상태별로 띄워 보고, 문장마다 고침이나 재생성 요청, 피드백을 남기는 작업용 검토 도구입니다. 실제 퀴즈 화면을 왼쪽에 그리고 오른쪽에 그 화면의 문장 목록과 모은 요청을 둡니다.">';

function htmlFiles(dir: string, prefix: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(join(distDir, dir))) {
    const path = join(dir, name);
    if (statSync(join(distDir, path)).isDirectory()) found.push(...htmlFiles(path, prefix));
    else if (name === "index.html") found.push(path);
  }
  return found.filter((path) => path.startsWith(prefix));
}

if (!existsSync(join(distDir, "review/index.html"))) {
  console.error("review-artifact: dist에 검토 도구가 없습니다. prod origin(SOCIAL_ORIGIN)이 아닌 빌드가 필요합니다.");
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const pages = [
  "review/index.html",
  ...REVIEW_TEST_IDS.map((testId) => `review/${testId}/index.html`),
  ...REVIEW_TEST_IDS.flatMap((testId) => htmlFiles(`test/${testId}`, `test/${testId}/`)),
];

// 1) dist 이름으로 모으기: 페이지와 그 페이지가 가리키는 자산을 따라감
const collected = new Map<string, string | Buffer>();
const pending: string[] = [];
const queue = (paths: readonly string[]): void => {
  for (const path of paths) if (!collected.has(path) && !pending.includes(path)) pending.push(path);
};

for (const page of pages) {
  const html = rewriteHtml(readFileSync(join(distDir, page), "utf8"), page);
  collected.set(page, html);
  queue(referencedAssets(html));
}
// artifact 첫 화면은 검토 도구 목록(뿌리 파일이라 주소가 한 단계 짧음).
const index = rewriteHtml(readFileSync(join(distDir, "review/index.html"), "utf8"), "index.html", SEARCH_META);
collected.set("index.html", index);

for (let path = pending.shift(); path !== undefined; path = pending.shift()) {
  const source = join(distDir, path);
  if (!existsSync(source)) {
    console.error(`review-artifact: 가리키는 파일이 dist에 없음: ${path}`);
    process.exit(1);
  }
  if (path.endsWith(".css")) {
    const css = rewriteCss(readFileSync(source, "utf8"));
    collected.set(path, css);
    queue(referencedAssets(css.replace(/url\((["']?)\.\//g, "url($1_astro/").replace(/url\((["']?)\.\.\/fonts\//g, "url($1fonts/")));
  } else if (path.endsWith(".js")) {
    const js = readFileSync(source, "utf8");
    collected.set(path, js);
    queue([...jsImports(js), ...referencedAssets(js)]);
  } else {
    collected.set(path, readFileSync(source));
  }
}
for (const icon of ICONS) collected.set(icon, readFileSync(join(distDir, icon)));

// 2) artifact 이름으로 쓰기: `_`로 시작하는 이름은 artifact 서버가 막음
const renamed = new Map<string, string>();
for (const path of collected.keys()) {
  const from = basename(path);
  const to = basename(artifactPath(path));
  if (from !== to) renamed.set(from, to);
}
const files: { as: string; path: string }[] = [];
for (const [path, content] of collected) {
  const as = artifactPath(path);
  const target = join(outDir, as);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, typeof content === "string" ? renameReferences(content, renamed) : content);
  files.push({ as, path: target });
}

const batches = publishBatches(files);
writeFileSync(join(outDir, "..", "review-artifact-batches.json"), `${JSON.stringify(batches, null, 2)}\n`);
console.log(`review-artifact: 파일 ${files.length}개, 게시 묶음 ${batches.length}개 → ${outDir}`);
