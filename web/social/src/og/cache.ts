// 링크 미리보기 그림(OG) 빌드 캐시: 입력이 같으면 지난 빌드의 PNG를 다시 씁니다(한 장 약 1.6초, social 빌드 시간 대부분).
// 키는 그림 입력(글, 그림 파일)과 그리는 코드, 글꼴 고정값(site-kit), 색 토큰, 로고, 앱 이름 원고, 라이브러리 판(package.json)의 sha256입니다.
// 캐시는 로컬 반복 빌드용입니다. CI와 배포는 캐시 폴더가 비어 있어 늘 새로 그립니다. OG_CACHE=off면 쓰지 않습니다.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { DESIGN_LOGO_DIR } from "@myungli/site-kit";
import { DESIGN_TOKENS_DIR, REPO_ROOT } from "@myungli/tokens";
import { STORE_LISTING_PATH } from "../config/paths.ts";

const OG_CACHE_DIR = join(REPO_ROOT, "web/.cache/og");

/** 모든 OG가 함께 기대는 그리기 입력. 하나라도 바뀌면 모든 그림을 다시 그립니다. */
const RENDER_INPUTS = [
  join(REPO_ROOT, "web/social/src/og"),
  join(REPO_ROOT, "web/social/src/draw"),
  join(REPO_ROOT, "web/packages/site-kit/src"),
  join(REPO_ROOT, "web/packages/site-kit/package.json"),
  join(REPO_ROOT, "web/social/package.json"),
  DESIGN_TOKENS_DIR,
  join(DESIGN_LOGO_DIR, "icon-large.png"),
  STORE_LISTING_PATH,
];

function filesUnder(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path)
    .sort()
    .flatMap((name) => filesUnder(join(path, name)));
}

/** 경로(폴더는 아래 파일 모두)의 이름과 내용을 합친 sha256. */
export function hashPaths(paths: readonly string[]): string {
  const hash = createHash("sha256");
  for (const file of paths.flatMap(filesUnder)) {
    hash.update(relative(REPO_ROOT, file));
    hash.update("\0");
    hash.update(readFileSync(file));
    hash.update("\0");
  }
  return hash.digest("hex");
}

let renderFingerprint: string | undefined;

/**
 * 같은 입력이면 캐시한 PNG를, 아니면 render 결과를 캐시에 남기고 돌려줍니다.
 * inputs는 그림에 들어가는 값(JSON), files는 그 그림만 쓰는 파일과 폴더입니다.
 */
export async function cachedPng(
  inputs: unknown,
  files: readonly string[],
  render: () => Promise<Uint8Array<ArrayBuffer>>,
  cacheDir: string = OG_CACHE_DIR,
): Promise<Uint8Array<ArrayBuffer>> {
  if (process.env.OG_CACHE === "off") return render();
  renderFingerprint ??= hashPaths(RENDER_INPUTS);
  const key = createHash("sha256").update(renderFingerprint).update(JSON.stringify(inputs)).update(hashPaths(files)).digest("hex");
  const path = join(cacheDir, `${key}.png`);
  if (existsSync(path)) return new Uint8Array(readFileSync(path));
  const png = await render();
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(path, png);
  return png;
}
