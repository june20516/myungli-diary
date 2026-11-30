// core 엔진 정답(`core/manseryeok_cases.json`, 계산 기준은 `core/docs/manseryeok-cases.md`)을 읽습니다.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface BirthCase {
  readonly id: string;
  readonly category: string;
  readonly input: {
    readonly calendar: "solar" | "lunar";
    readonly date: string;
    readonly is_leap_month: boolean;
    readonly time: string | null;
  };
  readonly solar_date: string;
  readonly pillars: { readonly year: string; readonly month: string; readonly day: string; readonly hour: string | null };
  readonly element_weights: Readonly<Record<string, number>>;
}

export interface EngineCases {
  readonly births: readonly BirthCase[];
  readonly seun: readonly { readonly year: number; readonly pillar: string; readonly ipchun: string }[];
  readonly day_pillars: readonly { readonly date: string; readonly pillar: string }[];
  readonly ten_gods: readonly { readonly day_stem: string; readonly other_stem: string; readonly ten_god: string }[];
}

const CASES_PATH = fileURLToPath(new URL("../../../../core/manseryeok_cases.json", import.meta.url));

export const engineCases: EngineCases = JSON.parse(readFileSync(CASES_PATH, "utf8")) as EngineCases;

export function parseDate(text: string): { year: number; month: number; day: number } {
  const [year, month, day] = text.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) throw new Error(`date ${text}`);
  return { year, month, day };
}
