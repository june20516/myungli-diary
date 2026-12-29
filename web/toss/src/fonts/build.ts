// 앱에 담는 글꼴. 이름과 server 문장은 미리 알 수 없어, 자주 쓰는 한글 2,350자(KS X 1001)를 모두 담습니다.
// 그 밖의 글자는 기기 글꼴로 나옵니다.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FONTS, buildTtfFonts, buildWebFonts, type WebFace } from "@myungli/site-kit";
import { appGlyphs } from "./glyphs.ts";

const FACES: readonly WebFace[] = [
  { family: "Pretendard", weight: 400, source: FONTS.regular },
  { family: "Pretendard", weight: 600, source: FONTS.semiBold },
  { family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum },
];
/** 내려받는 PDF에 넣는 글꼴. jsPDF가 TTF만 받습니다. 파일을 만들 때만 읽습니다(save/pdf.ts). */
const PDF_FACES = { "pretendard-400.ttf": FONTS.regularTtf, "pretendard-600.ttf": FONTS.semiBoldTtf, "gowun-dodum.ttf": FONTS.gowunDodum };
const CACHE_DIR = fileURLToPath(new URL("../../../.cache/toss-fonts/", import.meta.url));

/** 글꼴과 CSS를 캐시 폴더에 두고 그 폴더를 돌려줍니다. 글자나 원본이 바뀌면 폴더 이름이 바뀝니다. */
export async function writeFonts(): Promise<string> {
  const glyphs = appGlyphs();
  const key = createHash("sha256").update(JSON.stringify([glyphs, FACES, PDF_FACES])).digest("hex").slice(0, 12);
  const dir = join(CACHE_DIR, key);
  const css = join(dir, "fonts.css");
  if (existsSync(css)) return dir;
  const fonts = await buildWebFonts(FACES, [glyphs], "toss");
  const pdfFonts = await buildTtfFonts(PDF_FACES, glyphs);
  mkdirSync(dir, { recursive: true });
  for (const font of fonts) writeFileSync(join(dir, font.fileName), font.data);
  for (const [name, data] of pdfFonts) writeFileSync(join(dir, name), data);
  writeFileSync(css, fonts.map((font) =>
    `@font-face{font-family:"${font.family}";font-weight:${String(font.weight)};font-display:swap;src:url("./${font.fileName}") format("woff2")}`).join("\n"));
  return dir;
}
