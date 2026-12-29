// 입력 화면의 값을 사주 정보로 바꿉니다. 음력 날짜가 실제로 있는지와 음력 생일의 나이는 server가 결제 전에 판정합니다.
import { isTooYoung } from "./age.ts";
import { nameProblem, normalizeName, type NameProblem } from "./name.ts";
import type { Birth, CalendarDate, Person } from "./types.ts";

/** server internal/profile/validate.go의 supportedFrom, supportedTo. */
const FIRST_DATE: CalendarDate = { year: 1900, month: 1, day: 31 };
const LAST_YEAR = 2099;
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
  /** 한국 밖에서 태어났을 때만 고릅니다. null이면 한국 출생으로 계산합니다(D29, AQ8-R1). */
  readonly city: { readonly id: string; readonly timezone: string } | null;
}

export type BirthProblem = NameProblem | "date-invalid" | "date-out-of-range" | "date-too-young" | "leap-month-on-solar" | "time-invalid" | "gender-missing";

export type BirthResult = { readonly ok: true; readonly person: Person } | { readonly ok: false; readonly problems: readonly BirthProblem[] };

const KOREA = "Asia/Seoul";

function daysIn(calendar: Birth["calendar"], year: number, month: number): number {
  return calendar === "lunar" ? LUNAR_MONTH_DAYS : new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 다 넣은 날짜. 아니면 null. */
function enteredDate({ year, month, day }: BirthForm): CalendarDate | null {
  return year === null || month === null || day === null ? null : { year, month, day };
}

function dateProblem(calendar: Birth["calendar"], date: CalendarDate | null, today: CalendarDate): BirthProblem | null {
  if (date === null) return "date-invalid";
  const { year, month, day } = date;
  if (![year, month, day].every(Number.isInteger)) return "date-invalid";
  if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > daysIn(calendar, year, month)) return "date-invalid";
  const beforeFirst = year < FIRST_DATE.year || (calendar === "solar" && year === FIRST_DATE.year && month === 1 && day < FIRST_DATE.day);
  if (beforeFirst || year > LAST_YEAR) return "date-out-of-range";
  return calendar === "solar" && isTooYoung(date, today) ? "date-too-young" : null;
}

function birthTime(form: BirthForm): Birth["time"] | null {
  if (form.timeUnknown) return { status: "unknown" };
  return form.time !== null && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.time) ? { status: "known", value: form.time } : null;
}

export function validateBirth(form: BirthForm, today: CalendarDate): BirthResult {
  const { calendar, isLeapMonth, gender, city } = form;
  const name = normalizeName(form.name);
  const date = enteredDate(form);
  const time = birthTime(form);
  const problems = [
    nameProblem(name),
    dateProblem(calendar, date, today),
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
        timezone: city?.timezone ?? KOREA,
        place: city === null ? { status: "not_asked" } : { status: "city", cityId: city.id },
      },
    },
  };
}
