// 생년월일 칸 읽기. 브라우저 안에서만 쓰고 어디에도 보내지 않습니다.
import { computeChart, type BirthError, type BirthInput, type Chart } from "@myungli/saju";

export interface DateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/**
 * "1998.03.15", "1998.3.15", "1998. 3. 15.", "1998-03-15", "1998/3/15", "19980315"을 받습니다.
 * 꼴이 맞지 않으면 null(날짜가 실제로 있는지는 computeChart가 봅니다).
 */
export function parseBirthText(text: string): DateParts | null {
  const trimmed = text.trim().replace(/\.$/, "");
  const compact = /^(\d{4})(\d{2})(\d{2})$/.exec(trimmed);
  const separated = /^(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})$/.exec(trimmed);
  const match = compact ?? separated;
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** "14:30" 꼴(input type=time 값). 비었으면 null. */
export function parseTimeText(text: string): { hour: number; minute: number } | null | "INVALID" {
  if (text.trim() === "") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) return "INVALID";
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export interface BirthFieldValues {
  readonly date: string;
  readonly calendar: "solar" | "lunar";
  readonly isLeapMonth: boolean;
  readonly time: string;
  readonly timeUnknown: boolean;
}

export type BirthReading =
  | { readonly kind: "empty" }
  | { readonly kind: "invalid"; readonly error: BirthError; readonly field: "date" | "time" }
  | { readonly kind: "ok"; readonly input: BirthInput; readonly chart: Chart };

/** 칸 값으로 계산까지. 날짜가 비면 건너뛰기(empty)입니다. */
export function readBirth(values: BirthFieldValues): BirthReading {
  if (values.date.trim() === "") return { kind: "empty" };
  const date = parseBirthText(values.date);
  if (!date) return { kind: "invalid", error: "INVALID_DATE", field: "date" };
  const time = values.timeUnknown ? null : parseTimeText(values.time);
  if (time === "INVALID") return { kind: "invalid", error: "INVALID_DATE", field: "time" };
  const input: BirthInput = { calendar: values.calendar, ...date, isLeapMonth: values.calendar === "lunar" && values.isLeapMonth, time };
  const result = computeChart(input);
  if (!result.ok) return { kind: "invalid", error: result.error, field: "date" };
  return { kind: "ok", input, chart: result.chart };
}
