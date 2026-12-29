// 앱에 담는 글꼴. 이름과 server 문장은 미리 알 수 없어, 자주 쓰는 한글 2,350자(KS X 1001)를 모두 담습니다.
// 그 밖의 글자는 기기 글꼴로 나옵니다.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FONTS, buildWebFonts, type WebFace } from "@myungli/site-kit";

const FACES: readonly WebFace[] = [
  { family: "Pretendard", weight: 400, source: FONTS.regular },
  { family: "Pretendard", weight: 600, source: FONTS.semiBold },
  { family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum },
];
const CACHE_DIR = fileURLToPath(new URL("../../../.cache/toss-fonts/", import.meta.url));
const SYMBOLS = "~‘’“”…×";

const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, index) => first + index);

export function appGlyphs(): string {
  const ascii = String.fromCodePoint(...range(0x20, 0x7e));
  const hangul = new TextDecoder("euc-kr").decode(Uint8Array.from(range(0xb0, 0xc8).flatMap((row) => range(0xa1, 0xfe).flatMap((cell) => [row, cell]))));
  return ascii + SYMBOLS + hangul;
}

/** 글꼴과 CSS를 캐시 폴더에 두고 그 폴더를 돌려줍니다. 글자나 원본이 바뀌면 폴더 이름이 바뀝니다. */
export async function writeFonts(): Promise<string> {
  const glyphs = appGlyphs();
  const key = createHash("sha256").update(JSON.stringify([glyphs, FACES])).digest("hex").slice(0, 12);
  const dir = join(CACHE_DIR, key);
  const css = join(dir, "fonts.css");
  if (existsSync(css)) return dir;
  const fonts = await buildWebFonts(FACES, [glyphs], "toss");
  mkdirSync(dir, { recursive: true });
  for (const font of fonts) writeFileSync(join(dir, font.fileName), font.data);
  writeFileSync(css, fonts.map((font) =>
    `@font-face{font-family:"${font.family}";font-weight:${String(font.weight)};font-display:swap;src:url("./${font.fileName}") format("woff2")}`).join("\n"));
  return dir;
}
