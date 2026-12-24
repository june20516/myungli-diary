/** OS 공유 시트. */
export interface ShareSheet {
  /** PNG 파일을 글과 함께 공유합니다. 사용자가 고르거나 그냥 닫으면 끝납니다. */
  readonly sharePng: (uri: string, text: string) => Promise<void>;
}
