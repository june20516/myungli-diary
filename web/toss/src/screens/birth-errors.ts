import type { Birth } from "../birth/types.ts";
import type { BirthProblem } from "../birth/validate.ts";
import type { CopyKey } from "../copy/ko.ts";

export type Field = "name" | "date" | "time" | "gender";
export type FieldErrors = Readonly<Partial<Record<Field, CopyKey>>>;

/** 화면의 칸 순서. 첫 번째 잘못된 칸으로 초점을 옮깁니다. */
export const FIELDS: readonly Field[] = ["name", "date", "time", "gender"];

const PROBLEMS: Readonly<Record<BirthProblem, readonly [Field, CopyKey]>> = {
  "name-empty": ["name", "toss-birth.name-empty.error"],
  "name-too-long": ["name", "toss-birth.name-long.error"],
  "name-invalid-char": ["name", "toss-birth.name-char.error"],
  "date-invalid": ["date", "toss-birth.date-invalid.error"],
  "date-out-of-range": ["date", "toss-birth.date-range.error"],
  "date-too-young": ["date", "toss-birth.date-too-young.error"],
  "leap-month-on-solar": ["date", "toss-birth.date-invalid.error"],
  "time-invalid": ["time", "toss-birth.time-invalid.error"],
  "gender-missing": ["gender", "toss-birth.gender-empty.error"],
};

const REJECTIONS: Readonly<Record<string, BirthProblem>> = {
  "name.empty": "name-empty",
  "name.too_long": "name-too-long",
  "name.emoji": "name-invalid-char",
  "name.control": "name-invalid-char",
  "name.invalid_char": "name-invalid-char",
  "birth.out_of_range": "date-out-of-range",
  "birth.too_young": "date-too-young",
};

export function problemErrors(problems: readonly BirthProblem[]): FieldErrors {
  return Object.fromEntries(problems.map((problem) => PROBLEMS[problem]));
}

/** server가 받지 않은 까닭을 칸의 오류로. 모르는 코드는 null입니다. */
export function rejectionErrors(code: string, calendar: Birth["calendar"]): FieldErrors | null {
  if (code === "birth.invalid") return { date: calendar === "lunar" ? "toss-birth.lunar-invalid.error" : "toss-birth.date-invalid.error" };
  const problem = REJECTIONS[code];
  return problem === undefined ? null : problemErrors([problem]);
}
