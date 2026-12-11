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

/**
 * 그림 보내기. 글이 있으면 ① 파일과 글을 함께 공유 시트로 ② 안 되면 파일만 ③ 공유가 없으면 내려받기(design 신년 취미 README
 * "친구와 나 그림 버튼" AQ6 F29). 사용자가 공유 시트를 닫으면(AbortError) 다음 단계로 가지 않고, 그 밖의 공유 실패는 다음 단계로 갑니다.
 */
export async function shareImage(blob: Blob, fileName: string, shownText?: string): Promise<ShareOutcome> {
  const file = new File([blob], fileName, { type: blob.type });
  const attempts: ShareData[] = [...(shownText === undefined ? [] : [{ files: [file], text: unbindPhrases(shownText) }]), { files: [file] }];
  if (typeof navigator.share === "function") {
    for (const data of attempts) {
      if (!navigator.canShare?.(data)) continue;
      try {
        await navigator.share(data);
        return "shared";
      } catch (error) {
        if (isAbort(error)) return "cancelled";
      }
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
