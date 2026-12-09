// 문장 검토 도구 artifact 흉내 서버(#1622). claude.ai artifact처럼 파일을 `/_f/<게시 버전>/` 아래에서만 내주고, 그 밖의 주소는 404입니다.
// 폴더는 `pnpm e2e:build`가 만드는 web/.local/review-artifact/. Playwright webServer가 띄웁니다.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

export const ARTIFACT_PORT = 47297;
/** 게시 버전 자리(실제는 `1796794392-0f85` 같은 값). */
export const ARTIFACT_PREFIX = "/_f/e2e-version/";

const root = fileURLToPath(new URL("../.local/review-artifact/", import.meta.url));
const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname);
    if (!path.startsWith(ARTIFACT_PREFIX)) {
      response.writeHead(404).end("not found");
      return;
    }
    let file = normalize(join(root, path.slice(ARTIFACT_PREFIX.length)));
    if (!file.startsWith(root)) {
      response.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) {
      response.writeHead(404).end("not found");
      return;
    }
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(response);
  }).listen(ARTIFACT_PORT, "127.0.0.1");
}
