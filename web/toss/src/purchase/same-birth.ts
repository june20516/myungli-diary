import type { ReportSummary } from "../api/port.ts";
import type { Birth } from "../birth/types.ts";

function birthKey({ calendar, date, isLeapMonth, time, gender, timezone, place }: Birth): string {
  return JSON.stringify([
    calendar, date.year, date.month, date.day, isLeapMonth, gender, timezone,
    time.status === "known" ? time.value : null,
    place.status === "city" ? place.cityId : null,
  ]);
}

/** 부를 이름은 보지 않습니다. */
export function isSameBirth(a: Birth, b: Birth): boolean {
  return birthKey(a) === birthKey(b);
}

/** 이미 산 같은 사주의 리포트. 환불된 것은 뺍니다(지운 것은 server가 목록에서 뺌). */
export function sameBirthReports(reports: readonly ReportSummary[], birth: Birth): readonly ReportSummary[] {
  return reports.filter((report) => report.status !== "refunded" && isSameBirth(report.birth, birth));
}
