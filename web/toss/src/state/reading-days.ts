// 오늘 사면 하루하루 볼 수 있는 날의 수.
import { koreanToday } from "../birth/age.ts";

const FIRST_DAY = "2027-02-04";
const LAST_DAY = "2028-02-04";
const DAY_MS = 86_400_000;

/** 한국의 오늘. 2027-02-04 */
export function todayInKorea(): string {
  const { year, month, day } = koreanToday(new Date());
  return [year, month, day].map((part) => String(part).padStart(2, "0")).join("-");
}

/** 양 끝을 모두 셉니다. 달력의 날 수(counts)를 모두 더한 것과 같습니다. */
export function readingDays(today: string): { readonly kind: "full" | "late"; readonly days: number } {
  const from = today > FIRST_DAY ? today : FIRST_DAY;
  return { kind: from === FIRST_DAY ? "full" : "late", days: (Date.parse(LAST_DAY) - Date.parse(from)) / DAY_MS + 1 };
}
