import type { ReportSummary } from "../api/port.ts";
import type { Birth } from "../birth/types.ts";

/** 사주와, server가 알려 준 양력 생일. */
export interface DatedBirth {
  readonly birth: Birth;
  readonly solarBirthDate?: string;
}

function sameDate(a: DatedBirth, b: DatedBirth): boolean {
  // 음력과 양력으로 다르게 넣은 같은 날을 알아봅니다. 양력 생일을 모르면 넣은 날짜로 견줍니다.
  if (a.solarBirthDate !== undefined && b.solarBirthDate !== undefined) return a.solarBirthDate === b.solarBirthDate;
  const typed = ({ birth: { calendar, date, isLeapMonth } }: DatedBirth) => JSON.stringify([calendar, date.year, date.month, date.day, isLeapMonth]);
  return typed(a) === typed(b);
}

function sameRest(a: Birth, b: Birth): boolean {
  const rest = ({ gender, timezone, time, place }: Birth) => JSON.stringify([
    gender, timezone,
    time.status === "known" ? time.value : null,
    place.status === "city" ? place.cityId : null,
  ]);
  return rest(a) === rest(b);
}

/** 부를 이름은 보지 않습니다. */
export function isSameBirth(a: DatedBirth, b: DatedBirth): boolean {
  return sameDate(a, b) && sameRest(a.birth, b.birth);
}

/** 이미 산 같은 사주의 리포트. 환불된 것은 뺍니다(지운 것은 server가 목록에서 뺌). */
export function sameBirthReports(reports: readonly ReportSummary[], typed: DatedBirth): readonly ReportSummary[] {
  return reports.filter((report) => report.status !== "refunded" && isSameBirth(report, typed));
}
