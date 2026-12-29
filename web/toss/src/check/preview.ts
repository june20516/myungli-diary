/** 가짜 결제가 있는 시험 화면은 staging과 로컬에만 만듭니다. */
export function assertPreviewOrigin(origin: string | undefined): void {
  if (origin === "https://social.staging.myungli-diary.app" || origin?.startsWith("http://127.0.0.1:") === true) return;
  throw new Error(`시험 화면은 staging과 로컬에만 만듭니다. SOCIAL_ORIGIN: ${origin ?? "없음"}`);
}
