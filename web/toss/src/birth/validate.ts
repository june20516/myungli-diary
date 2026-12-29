// 입력 화면의 값을 사주 정보로 바꿉니다. 음력 날짜가 실제로 있는지(윤달, 30일)는 server의 엔진이 판정합니다.
import type { Birth, Person } from "./types.ts";

/** server internal/profile/validate.go의 supportedFrom, supportedTo. */
export const FIRST_DATE = "1900-01-31";
export const LAST_DATE = "2099-12-31";
export const NAME_MAX = 10;
const LUNAR_MONTH_DAYS = 30;

export interface BirthForm {
  readonly name: string;
  readonly calendar: Birth["calendar"];
  readonly year: number | null;
  readonly month: number | null;
  readonly day: number | null;
  readonly isLeapMonth: boolean;
  /** HH:MM. null이면 아직 넣지 않음 */
  readonly time: string | null;
  readonly timeUnknown: boolean;
  readonly gender: Birth["gender"] | null;
  readonly city: { readonly id: string; readonly timezone: string } | null;
}

export type BirthProblem = "name-empty" | "name-too-long" | "date-invalid" | "date-out-of-range" | "leap-month-on-solar" | "time-invalid" | "gender-missing";

export type BirthResult = { readonly ok: true; readonly person: Person } | { readonly ok: false; readonly problems: readonly BirthProblem[] };

const DEFAULT_TIMEZONE = "Asia/Seoul";

function daysIn(form: BirthForm, year: number, month: number): number {
  return form.calendar === "lunar" ? LUNAR_MONTH_DAYS : new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 있는 날짜면 YYYY-MM-DD, 아니면 null. */
function dateText(form: BirthForm): string | null {
  const { year, month, day } = form;
  if (year === null || month === null || day === null) return null;
  if (![year, month, day].every(Number.isInteger)) return null;
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > daysIn(form, year, month)) return null;
  return `${String(year)}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function nameProblem(name: string): BirthProblem | null {
  if (name === "") return "name-empty";
  // server와 같이 코드 포인트로 셉니다.
  return [...name].length > NAME_MAX ? "name-too-long" : null;
}

function dateProblem(date: string | null): BirthProblem | null {
  if (date === null) return "date-invalid";
  return date < FIRST_DATE || date > LAST_DATE ? "date-out-of-range" : null;
}

function birthTime(form: BirthForm): Birth["time"] | null {
  if (form.timeUnknown) return { status: "unknown" };
  return form.time !== null && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.time) ? { status: "known", value: form.time } : null;
}

export function validateBirth(form: BirthForm): BirthResult {
  const name = form.name.trim();
  const date = dateText(form);
  const time = birthTime(form);
  const { calendar, isLeapMonth, gender, city } = form;
  const problems = [
    nameProblem(name),
    dateProblem(date),
    calendar === "solar" && isLeapMonth ? "leap-month-on-solar" : null,
    time === null ? "time-invalid" : null,
    gender === null ? "gender-missing" : null,
  ].filter((problem): problem is BirthProblem => problem !== null);
  if (problems.length > 0 || date === null || time === null || gender === null) return { ok: false, problems };
  return {
    ok: true,
    person: {
      name,
      birth: {
        calendar, date, isLeapMonth, time, gender,
        timezone: city?.timezone ?? DEFAULT_TIMEZONE,
        place: city === null ? { status: "skipped" } : { status: "city", cityId: city.id },
      },
    },
  };
}
