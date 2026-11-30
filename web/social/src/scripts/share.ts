// 링크와 이미지 보내기: Web Share가 되면 공유 시트, 아니면 복사나 내려받기.

export type ShareOutcome = "shared" | "copied" | "downloaded" | "cancelled";

const isAbort = (error: unknown): boolean => error instanceof DOMException && error.name === "AbortError";

export async function shareLink(url: string, text?: string): Promise<ShareOutcome> {
  const payload: ShareData = text === undefined ? { url } : { text, url };
  if (typeof navigator.share === "function" && (navigator.canShare?.(payload) ?? true)) {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (error) {
      if (isAbort(error)) return "cancelled";
    }
  }
  await navigator.clipboard.writeText(text === undefined ? url : `${text} ${url}`);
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
