import type { CrashReporter, CrashSummary } from '@/core/platform/crash-reporter';

/** 보고한 요약을 모아 두는 가짜. */
export class FakeCrashReporter implements CrashReporter {
  readonly errors: CrashSummary[] = [];
  readonly breadcrumbs: string[] = [];

  record(summary: CrashSummary): void {
    this.errors.push(summary);
  }

  setUser(): void {
    // 시험이 보지 않습니다.
  }

  breadcrumb(screenId: string): void {
    this.breadcrumbs.push(screenId);
  }
}
