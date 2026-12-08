// 스토어 배지 상표 고지 한 줄(#1543, writing #1556, design V137 "스토어 자리"). 배지가 보일 때(release live)만 냅니다.
import type { Release } from "../config/site.ts";
import type { Copy } from "./load.ts";

/** IA 슬롯 id. 다른 슬롯처럼 원고에 반드시 있습니다(loadCopy가 대조). */
export const TRADEMARK_SLOT = "web-landing.footer.trademark";

/** 아래쪽에 낼 상표 고지 줄. 출시 전이면 배지가 없으므로 undefined입니다. */
export function trademarkLine(copy: Pick<Copy, "text">, release: Release): string | undefined {
  return release === "live" ? copy.text(TRADEMARK_SLOT) : undefined;
}
