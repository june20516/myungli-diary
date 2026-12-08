// OG(satori)가 그리는 이모지: Noto Emoji SVG(googlefonts/noto-emoji 2D/svg, 그림은 Apache 2.0)를 고정 commit과 sha256으로 받아 씁니다.
// satori는 글꼴에 없는 이모지를 loadAdditionalAsset("emoji", 글자 묶음)으로 묻고, 돌려준 그림을 그 자리에 그립니다.
// 원고가 바뀌어 표에 없는 이모지가 생기면 그리기 전에 멈춥니다(빈 네모가 조용히 나가지 않게).
import { join } from "node:path";
import { ensureFonts, type FontSource } from "@myungli/site-kit";
import { REPO_ROOT } from "@myungli/tokens";

/** 2D/svg로 옮긴 commit("Add emoji 18 SVGs and change the directory structure"). */
const NOTO_EMOJI_COMMIT = "9411589157168199e31fab898cb64ea633b6b81a";
const NOTO_EMOJI_SVG = `https://raw.githubusercontent.com/googlefonts/noto-emoji/${NOTO_EMOJI_COMMIT}/2D/svg`;
const EMOJI_CACHE_DIR = join(REPO_ROOT, "web/.cache/emoji");

/** 파일 이름 코드 → sha256. 원고에 새 이모지가 생기면 받은 파일로 sha256을 계산해 더합니다. */
// FE0F가 든 ZWJ 시퀀스는 Noto 파일 이름에 FE0F가 남는 것이 있어 emojiCode와 다를 수 있으니, 더할 때 실제 파일 이름과 sha256을 확인합니다.
export const NOTO_EMOJI: Readonly<Record<string, string>> = {
  "1f525": "dbea451b6cba787df0bb9bc84ceec1bed96e499e8b876b80682ce323f83b1a1b",
};

const VARIATION_SELECTOR_16 = 0xfe0f;
const PICTOGRAPHIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

/** Noto 파일 이름 코드: 코드포인트를 소문자 16진으로 _로 잇고 FE0F는 뺍니다(ZWJ 200d는 남김). */
export function emojiCode(segment: string): string {
  return [...segment]
    .map((char) => char.codePointAt(0) ?? 0)
    .filter((codePoint) => codePoint !== VARIATION_SELECTOR_16)
    .map((codePoint) => codePoint.toString(16))
    .join("_");
}

/** 글에서 이모지 글자 묶음(grapheme)만. */
export function emojiSegments(text: string): string[] {
  return [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text)].map(({ segment }) => segment).filter((segment) => PICTOGRAPHIC.test(segment));
}

/** 글들에 나오는 이모지 중 표에 없는 코드. */
export function missingEmoji(texts: readonly string[]): string[] {
  return [...new Set(texts.flatMap(emojiSegments).map(emojiCode))].filter((code) => !(code in NOTO_EMOJI));
}

function emojiSource(code: string): FontSource {
  const sha256 = NOTO_EMOJI[code];
  if (sha256 === undefined) throw new Error(`Noto Emoji 표에 없는 이모지: ${code}`);
  return { name: `emoji_u${code}.svg`, url: `${NOTO_EMOJI_SVG}/emoji_u${code}.svg`, sha256 };
}

/** satori loadAdditionalAsset의 이모지 답: SVG data URL. */
export async function emojiDataUrl(segment: string): Promise<string> {
  const source = emojiSource(emojiCode(segment));
  const svg = (await ensureFonts([source], EMOJI_CACHE_DIR)).get(source.name);
  if (!svg) throw new Error(`이모지를 받지 못함: ${source.name}`);
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}
