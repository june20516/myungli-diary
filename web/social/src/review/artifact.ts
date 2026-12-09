// 문장 검토 도구 artifact 빌드의 변환(#1622). artifact는 `https://<slug>.frame.claudeusercontent.com/_f/<게시 버전>/` 아래에서
// 열려 `/`로 시작하는 주소가 깨집니다. 그래서 페이지마다 맨 앞에 사이트 뿌리를 가리키는 `<base>`를 두고 HTML 안 사이트 주소를
// 뿌리 기준(`_astro/…`)으로 바꿉니다. 페이지 기준 상대 주소(`../../_astro/…`)는 ClientRouter가 새 페이지 머리를 옮기는 동안
// 앞 페이지 주소로 풀려 깨지므로 쓰지 않습니다. `<base>`는 transition persist로 페이지를 옮겨도 처음 것이 남고, 스크립트가 만드는
// 주소(config/routes.ts)는 전역에 둔 뿌리 경로를 따릅니다. CSS 파일 안 주소는 그 파일 기준입니다. 파일 읽기와 쓰기는 scripts/review-artifact.ts.
import { SITE_ROOT_GLOBAL } from "../config/routes.ts";

/** 사이트 안 주소로 보는 첫 부분. 이 밖(`/v1/` 집계 API 등)은 artifact에서 어차피 막혀 그대로 둡니다. */
const SITE_PATH = String.raw`(?:_astro/|fonts/|test/|review/|favicon\.ico|icon-192\.png|apple-touch-icon\.png)`;

/** 따옴표, 괄호, 등호, 쉼표, 공백 바로 뒤의 `/` + 사이트 안 주소. `http://host/test/`처럼 주소 중간의 `/`는 건드리지 않습니다. */
const ROOT_PATH = new RegExp(String.raw`(?<=["'(=,\s])/(?=${SITE_PATH})`, "g");

/** 파일 경로(뿌리 기준, 예: `review/new-year-hobby-v2/index.html`)에서 뿌리로 가는 상대 주소. 뿌리 파일이면 `./`. */
export function relativeRoot(filePath: string): string {
  const depth = filePath.split("/").length - 1;
  return depth === 0 ? "./" : "../".repeat(depth);
}

/** `<base>`의 transition persist 이름. ClientRouter가 새 페이지의 같은 이름 요소 대신 처음 요소를 남깁니다. */
export const BASE_PERSIST = "myungli-site-root";

/**
 * 페이지 머리 맨 앞에 둘 태그. `<base>`는 파일 기준 상대 주소로 뿌리를 가리키고, 바로 뒤 스크립트가 그 값을 절대 주소로 굳혀
 * (페이지를 옮긴 뒤에도 같은 뿌리) 전역에 뿌리 경로를 둡니다. 옮긴 뒤 다시 돌아도 이미 굳은 값은 그대로입니다.
 */
export function siteRootHead(rel: string): string {
  const script = [
    `const base = document.querySelector('base[data-astro-transition-persist="${BASE_PERSIST}"]');`,
    `if (base && !/^[a-z][a-z0-9+.-]*:/i.test(base.getAttribute("href") ?? "")) base.href = new URL(base.getAttribute("href") ?? "./", location.href).href;`,
    `globalThis.${SITE_ROOT_GLOBAL} ??= new URL(base ? base.href : ${JSON.stringify(rel)}, location.href).pathname;`,
  ].join(" ");
  return `<base href="${rel}" data-astro-transition-persist="${BASE_PERSIST}"><script>{ ${script} }</script>`;
}

/** 페이지별 첫 화면 글꼴 부분 집합(`fonts/<글꼴>-first-<해시>.woff2`, 빠른 첫 화면용). 같은 글꼴의 일부라 빼도 전체 글꼴로 똑같이 그립니다. */
const FIRST_SCREEN_FONT = String.raw`fonts/[\w-]+-first-[0-9a-f]+\.woff2`;

/**
 * 첫 화면 글꼴 부분 집합의 preload와 `@font-face`를 뺍니다. 페이지마다 따로라 그대로 두면 artifact 파일이 500개 늘어
 * (publish_files 한 번 256개) 게시가 여러 번으로 나뉩니다.
 */
export function dropFirstScreenFonts(html: string): string {
  return html
    .replace(new RegExp(String.raw`<link rel="preload" href="${FIRST_SCREEN_FONT}"[^>]*>`, "g"), "")
    .replace(new RegExp(String.raw`@font-face\{[^}]*${FIRST_SCREEN_FONT}[^}]*\}`, "g"), "");
}

/** HTML 하나를 artifact용으로 바꿉니다. `extraHead`는 뿌리 스크립트 뒤에 넣을 태그(예: 검색 설명). */
export function rewriteHtml(html: string, filePath: string, extraHead = ""): string {
  const rel = relativeRoot(filePath);
  const replaced = dropFirstScreenFonts(html.replace(ROOT_PATH, ""));
  const head = /<head(?:\s[^>]*)?>/i.exec(replaced);
  if (head === null) throw new Error(`<head> 없음: ${filePath}`);
  const at = head.index + head[0].length;
  if (/<base[\s>]/i.test(replaced)) throw new Error(`이미 <base>가 있음: ${filePath}`);
  return `${replaced.slice(0, at)}${siteRootHead(rel)}${extraHead}${replaced.slice(at)}`;
}

/** `_astro/` 안 CSS의 `url(/_astro/…)`, `url(/fonts/…)`를 그 CSS 파일 기준 상대 주소로 바꿉니다. */
export function rewriteCss(css: string): string {
  return css.replace(/url\((["']?)\/_astro\//g, "url($1./").replace(/url\((["']?)\/fonts\//g, "url($1../fonts/");
}

/** 바꾼 HTML, CSS, JS에서 가리키는 `_astro/`, `fonts/` 파일 이름(뿌리 기준 경로). */
export function referencedAssets(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(/(?:^|[^\w-])((?:_astro|fonts)\/[\w.@~-]+\.\w+)/g)) if (match[1] !== undefined) found.add(match[1]);
  return [...found];
}

/** `_astro/` 안 JS가 상대 주소로 불러오는 같은 폴더 파일(`./x.js`). */
export function jsImports(js: string): string[] {
  const found = new Set<string>();
  for (const match of js.matchAll(/["'`]\.\/([\w.@~-]+\.(?:js|css))["'`]/g)) if (match[1] !== undefined) found.add(`_astro/${match[1]}`);
  return [...found];
}

/** artifact 안의 자산 폴더. artifact 서버는 `_`로 시작하는 이름을 자기 몫으로 막아 `_astro/`를 쓸 수 없습니다. */
export const ARTIFACT_ASSET_DIR = "assets";

/** dist 경로를 artifact 경로로: `_astro/`는 `assets/`, `_`로 시작하는 파일 이름은 앞의 `_`와 `.`를 떼고 `x-`를 붙임. */
export function artifactPath(distPath: string): string {
  return distPath
    .split("/")
    .map((segment, index) => (index === 0 && segment === "_astro" ? ARTIFACT_ASSET_DIR : segment.startsWith("_") ? `x-${segment.replace(/^[_.]+/, "")}` : segment))
    .join("/");
}

/** 글 파일 안의 dist 이름을 artifact 이름으로. `renamed`는 바뀐 파일 이름(폴더 뺀 끝 이름)의 dist 이름과 artifact 이름 쌍. */
export function renameReferences(text: string, renamed: ReadonlyMap<string, string>): string {
  let result = text.replaceAll("_astro/", `${ARTIFACT_ASSET_DIR}/`);
  for (const [from, to] of renamed) result = result.replaceAll(from, to);
  return result;
}

/** publish_files 한 번에 보낼 수 있는 파일 수. */
export const PUBLISH_BATCH = 256;

/** 파일 목록을 게시 묶음으로 나눕니다. index.html이 있는 묶음을 맨 앞에 둡니다(새 artifact는 index.html이 있어야 만들어짐). */
export function publishBatches<T extends { readonly as: string }>(files: readonly T[], size = PUBLISH_BATCH): T[][] {
  const ordered = [...files].sort((a, b) => (a.as === "index.html" ? -1 : b.as === "index.html" ? 1 : a.as.localeCompare(b.as)));
  const batches: T[][] = [];
  for (let start = 0; start < ordered.length; start += size) batches.push(ordered.slice(start, start + size));
  return batches;
}
