// 입력 칸의 글자와 사주 정보 사이.
import type { Birth, CalendarDate, Person } from "./types.ts";
import type { BirthForm } from "./validate.ts";

export interface EnteredCity {
  readonly id: string;
  readonly timezone: string;
  readonly label: string;
}

/** 입력 화면이 들고 있는 값. 숫자는 넣은 글자 그대로입니다. */
export interface BirthEntry {
  readonly name: string;
  readonly calendar: Birth["calendar"];
  /** 19640512 */
  readonly date: string;
  readonly isLeapMonth: boolean;
  /** 0620 */
  readonly time: string;
  readonly timeUnknown: boolean;
  readonly gender: Birth["gender"] | null;
  readonly city: EnteredCity | null;
}

export const EMPTY_ENTRY: BirthEntry = { name: "", calendar: "solar", date: "", isLeapMonth: false, time: "", timeUnknown: false, gender: null, city: null };

/** 숫자만 length자리까지. */
export function digits(text: string, length: number): string {
  return text.replace(/\D/g, "").slice(0, length);
}

export function enteredDate(date: string): CalendarDate | null {
  return date.length === 8 ? { year: Number(date.slice(0, 4)), month: Number(date.slice(4, 6)), day: Number(date.slice(6)) } : null;
}

export function enteredTime(time: string): string | null {
  return time.length === 4 ? `${time.slice(0, 2)}:${time.slice(2)}` : null;
}

export function toForm(entry: BirthEntry): BirthForm {
  const date = enteredDate(entry.date);
  return {
    ...entry,
    year: date?.year ?? null,
    month: date?.month ?? null,
    day: date?.day ?? null,
    isLeapMonth: entry.calendar === "lunar" && entry.isLeapMonth,
    time: enteredTime(entry.time),
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** 저장해 둔 입력을 다시 채웁니다. */
export function fromPerson({ name, birth, placeLabel = "" }: Person): BirthEntry {
  const { year, month, day } = birth.date;
  return {
    name,
    calendar: birth.calendar,
    date: `${String(year)}${pad(month)}${pad(day)}`,
    isLeapMonth: birth.isLeapMonth,
    time: birth.time.status === "known" ? birth.time.value.replace(":", "") : "",
    timeUnknown: birth.time.status === "unknown",
    gender: birth.gender,
    city: birth.place.status === "city" ? { id: birth.place.cityId, timezone: birth.timezone, label: placeLabel } : null,
  };
}
