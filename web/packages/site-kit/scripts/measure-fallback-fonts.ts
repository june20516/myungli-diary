// 대체 글꼴 표(src/fonts/fallback-system.ts)를 시스템 글꼴 파일에서 잽니다(#1576). macOS에서 돌립니다(Apple SD Gothic Neo, Hiragino Sans, Arial은 macOS 파일).
// Noto Sans CJK(Android, Linux의 기본 CJK 글꼴)는 고정 commit 주소와 sha256으로 받아 web/.cache/fonts/에 둡니다(SIL OFL 1.1).
// --check는 파일을 쓰지 않고, commit된 표와 다르면 exit 1입니다.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ensureFonts, FONT_CACHE_DIR, type FontSource } from "../src/fonts/source.ts";
import { faceMetrics, openFont } from "../src/fonts/metrics.ts";
import type { SystemFace, SystemFontId } from "../src/fonts/fallback.ts";
import { join } from "node:path";

const OUTPUT_PATH = fileURLToPath(new URL("../src/fonts/fallback-system.ts", import.meta.url));

const NOTO_CJK = "https://raw.githubusercontent.com/notofonts/noto-cjk/523d033d6cb47f4a80c58a35753646f5c3608a78/Sans/OTC"; // 태그 Sans2.004
const NOTO_SOURCES = {
  regular: { name: "NotoSansCJK-Regular.ttc", url: `${NOTO_CJK}/NotoSansCJK-Regular.ttc`, sha256: "b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a" },
  medium: { name: "NotoSansCJK-Medium.ttc", url: `${NOTO_CJK}/NotoSansCJK-Medium.ttc`, sha256: "197d5e1e019faca33a4d55931c7d68b8056f3b97cb862049f5cb8de9efdfb8ce" },
  bold: { name: "NotoSansCJK-Bold.ttc", url: `${NOTO_CJK}/NotoSansCJK-Bold.ttc`, sha256: "faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb" },
} as const satisfies Record<string, FontSource>;

const MAC_FONTS = "/System/Library/Fonts";
const NOTO_PATH = (source: FontSource) => join(FONT_CACHE_DIR, source.name);

interface FaceFile {
  readonly system: SystemFontId;
  readonly weight: number;
  readonly path: string;
  readonly postscriptName?: string;
}

/** 시스템 글꼴의 굵기별 파일. Hiragino Sans는 macOS가 보통 굵기로 W3, 굵게로 W6을 씁니다. Noto Sans CJK에는 600이 없어 400, 500, 700만 둡니다. */
const FACE_FILES: readonly FaceFile[] = [
  ...(
    [
      [400, "Regular"],
      [500, "Medium"],
      [600, "SemiBold"],
      [700, "Bold"],
    ] as const
  ).map(([weight, style]) => ({ system: "apple-sd-gothic-neo" as const, weight, path: `${MAC_FONTS}/AppleSDGothicNeo.ttc`, postscriptName: `AppleSDGothicNeo-${style}` })),
  ...(
    [
      [400, "W3"],
      [500, "W4"],
      [600, "W6"],
    ] as const
  ).map(([weight, style]) => ({ system: "hiragino-sans" as const, weight, path: `${MAC_FONTS}/ヒラギノ角ゴシック ${style}.ttc`, postscriptName: `HiraginoSans-${style}` })),
  ...(["kr", "jp"] as const).flatMap((region) =>
    (
      [
        [400, NOTO_SOURCES.regular, "Regular"],
        [500, NOTO_SOURCES.medium, "Medium"],
        [700, NOTO_SOURCES.bold, "Bold"],
      ] as const
    ).map(([weight, source, style]) => ({ system: `noto-sans-cjk-${region}` as const, weight, path: NOTO_PATH(source), postscriptName: `NotoSansCJK${region}-${style}` })),
  ),
  { system: "arial", weight: 400, path: `${MAC_FONTS}/Supplemental/Arial.ttf` },
  { system: "arial", weight: 700, path: `${MAC_FONTS}/Supplemental/Arial Bold.ttf` },
];

function round(value: number): number {
  return Number(value.toFixed(5));
}

export async function measureSystemFaces(): Promise<SystemFace[]> {
  await ensureFonts(Object.values(NOTO_SOURCES));
  return FACE_FILES.map((file) => {
    if (!existsSync(file.path)) throw new Error(`글꼴 파일이 없음(macOS에서 돌립니다): ${file.path}`);
    const font = openFont(readFileSync(file.path), file.postscriptName);
    const { advance } = faceMetrics(font);
    return {
      system: file.system,
      weight: file.weight,
      localNames: [...new Set([font.fullName, font.postscriptName])],
      advance: Object.fromEntries(Object.entries(advance).map(([lang, value]) => [lang, round(value)])),
    };
  });
}

function macOsVersion(): string {
  return execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }).trim();
}

export function renderTable(faces: readonly SystemFace[], measuredOn: string): string {
  return [
    "// 생성물입니다. 손으로 고치지 않습니다. 만든 곳: scripts/measure-fallback-fonts.ts (`pnpm --filter @myungli/site-kit measure-fallback`).",
    `// 잰 파일: macOS ${measuredOn}의 Apple SD Gothic Neo, Hiragino Sans, Arial, Noto Sans CJK Sans2.004(고정 commit).`,
    'import type { SystemFace } from "./fallback.ts";',
    "",
    "export const SYSTEM_FACES: readonly SystemFace[] = [",
    ...faces.map((face) => `  ${JSON.stringify(face)},`),
    "];",
    "",
  ].join("\n");
}

/** 표의 값만 비교합니다(머리 줄의 macOS 버전은 빼고). */
function tableBody(source: string): string {
  return source.slice(source.indexOf("export const"));
}

if (import.meta.main) {
  const table = renderTable(await measureSystemFaces(), macOsVersion());
  if (process.argv.includes("--check")) {
    if (tableBody(readFileSync(OUTPUT_PATH, "utf8")) !== tableBody(table)) {
      console.error("fallback-system.ts가 이 기기의 시스템 글꼴과 다릅니다. `pnpm --filter @myungli/site-kit measure-fallback`로 다시 만들고 차이를 확인하세요.");
      process.exit(1);
    }
    console.log("fallback-system.ts: 시스템 글꼴과 같음");
  } else {
    writeFileSync(OUTPUT_PATH, table);
    console.log(`fallback-system.ts를 만들었습니다(macOS ${macOsVersion()}).`);
  }
}
