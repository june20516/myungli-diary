// 링크와 이미지 보내기: Web Share가 되면 공유 시트, 아니면 복사나 내려받기.
import type { ShareShape } from "../tests/types.ts";
import { unbindPhrases } from "../text/phrase.ts";

export type ShareOutcome = "shared" | "copied" | "downloaded" | "cancelled";

/** 공유 시트에 넘길 값. 글이 없으면 주소만. */
export function sharePayload(url: string, shownText: string | undefined, shape: ShareShape): ShareData {
  if (shownText === undefined) return { url };
  // 화면용 원고의 줄바꿈 구 묶음(U+00A0)은 보내는 글에 남기지 않습니다(design v2.md 6절).
  const text = unbindPhrases(shownText);
  return shape === "oneText" ? { text: `${text} ${url}` } : { text, url };
}

const isAbort = (error: unknown): boolean => error instanceof DOMException && error.name === "AbortError";

export async function shareLink(url: string, text: string | undefined, shape: ShareShape): Promise<ShareOutcome> {
  const payload = sharePayload(url, text, shape);
  if (typeof navigator.share === "function" && (navigator.canShare?.(payload) ?? true)) {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (error) {
      if (isAbort(error)) return "cancelled";
    }
  }
  await navigator.clipboard.writeText(text === undefined ? url : `${unbindPhrases(text)} ${url}`);
  return "copied";
}

export async function shareImage(blob: Blob, fileName: string): Promise<ShareOutcome> {
  const file = new File([blob], fileName, { type: blob.type });
  if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      if (isAbort(error)) return "cancelled";
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return "downloaded";
}
