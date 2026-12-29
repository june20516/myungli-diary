import type { CrashReporter, CrashSummary } from '@/core/platform/crash-reporter';

/** 보고한 요약을 모아 두는 가짜. */
export class FakeCrashReporter implements CrashReporter {
  readonly errors: CrashSummary[] = [];
  readonly breadcrumbs: string[] = [];
  /** 마지막으로 이은 계정. */
  userId: string | null = null;

  record(summary: CrashSummary): void {
    this.errors.push(summary);
  }

  setUser(accountId: string | null): void {
    this.userId = accountId;
  }

  breadcrumb(screenId: string): void {
    this.breadcrumbs.push(screenId);
  }
}
