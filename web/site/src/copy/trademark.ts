// 스토어 배지 상표 고지 한 줄(#1543, writing #1556, design V137 "스토어 자리"). 배지가 보일 때(release live)만 냅니다.
import type { Release } from "../config/site.ts";
import type { Copy } from "./load.ts";

/** IA 슬롯 id. 지휘 브랜치 root/landing-trademark와 writing #1556 원고가 함께 병합되면 생깁니다. */
export const TRADEMARK_SLOT = "web-landing.footer.trademark";

/**
 * 아래쪽에 낼 상표 고지 줄. 출시 전이면 undefined입니다.
 * 출시 뒤인데 원고에 줄이 없으면 빌드를 멈춥니다(배지만 있고 고지가 없는 화면을 내지 않음).
 */
export function trademarkLine(copy: Pick<Copy, "lang" | "optionalText">, release: Release): string | undefined {
  if (release === "soon") return undefined;
  const line = copy.optionalText(TRADEMARK_SLOT);
  if (line === undefined) throw new Error(`출시 뒤(release: live)에는 상표 고지 원고 ${TRADEMARK_SLOT}가 있어야 합니다: ${copy.lang}`);
  return line;
}
