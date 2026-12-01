import { LIBRARY_LAST_YEAR, koreanLunarToSolar, sajuMonthAt, type SolarDate } from "./calendar.ts";
import { elementWeights } from "./elements.ts";
import { dayIndex, hourPillar, monthPillar, pillarAt, yearPillar } from "./ganji.ts";
import { correctedTime, seoulLocalToUtc } from "./seoul-time.ts";
import type { BirthError, BirthInput, ChartResult, Pillar } from "./types.ts";

/** 받는 양력 출생일 범위. 한국이 UTC+9를 쓰기 시작한 날부터 라이브러리 표 끝까지. */
export const MIN_BIRTH = { year: 1912, month: 1, day: 1 } as const;
export const MAX_BIRTH = { year: LIBRARY_LAST_YEAR, month: 12, day: 31 } as const;

const KST_OFFSET_MS = 9 * 3_600_000;
const ZI_HOUR_START = 23;
const NOON = 12;

const isInteger = (value: number, min: number, max: number): boolean =>
  Number.isInteger(value) && value >= min && value <= max;

function isRealSolarDate({ year, month, day }: SolarDate): boolean {
  if (!isInteger(year, 1, 9999) || !isInteger(month, 1, 12) || !isInteger(day, 1, 31)) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const dayNumber = ({ year, month, day }: SolarDate): number => Date.UTC(year, month - 1, day);
const inRange = (date: SolarDate): boolean =>
  dayNumber(date) >= dayNumber(MIN_BIRTH) && dayNumber(date) <= dayNumber(MAX_BIRTH);

function solarDateOf(input: BirthInput): SolarDate | BirthError {
  if (input.calendar === "solar") {
    if (!isRealSolarDate(input)) return "INVALID_DATE";
    return inRange(input) ? input : "OUT_OF_RANGE";
  }
  if (!isInteger(input.year, 1, 9999) || !isInteger(input.month, 1, 12) || !isInteger(input.day, 1, 30)) {
    return "INVALID_DATE";
  }
  // 음력 1911년 끝은 양력 1912년이라 한 해 앞부터 바꿔 보고, 양력 범위로 거릅니다.
  if (input.year < MIN_BIRTH.year - 1 || input.year > MAX_BIRTH.year) return "OUT_OF_RANGE";
  const solar = koreanLunarToSolar(input.year, input.month, input.day, input.isLeapMonth);
  // 범위 끝 해의 음력은 라이브러리 표 밖 양력으로 넘어가 "없는 날짜"로 오므로 범위 밖으로 봅니다.
  if (solar === null) return input.year >= MAX_BIRTH.year || input.year < MIN_BIRTH.year ? "OUT_OF_RANGE" : "NO_SUCH_LUNAR_DATE";
  return inRange(solar) ? solar : "OUT_OF_RANGE";
}

function yearAndMonth(utcMs: number): { year: Pillar; month: Pillar } {
  const kstYear = new Date(utcMs + KST_OFFSET_MS).getUTCFullYear();
  const { sajuYear, monthOrdinal } = sajuMonthAt(utcMs, kstYear);
  const year = yearPillar(sajuYear);
  return { year, month: monthPillar(year.stem, monthOrdinal) };
}

/**
 * 출생 정보로 네 기둥과 오행 분포를 냅니다(core `docs/manseryeok-cases.md` 계산 기준).
 * 연주와 월주는 출생 절대 시각과 절입 시각을 견주고, 일주와 시주는 보정 시각(UTC+8:30)과 자시 통합으로 정합니다.
 * 시각을 모르면 연주와 월주는 출생일 현지 정오, 일주는 그 날짜로 정하고 시주는 없습니다.
 */
export function computeChart(input: BirthInput): ChartResult {
  const solar = solarDateOf(input);
  if (typeof solar === "string") return { ok: false, error: solar };
  const { time } = input;
  if (time && (!isInteger(time.hour, 0, 23) || !isInteger(time.minute, 0, 59))) {
    return { ok: false, error: "INVALID_DATE" };
  }

  if (time === null) {
    const { utcMs } = seoulLocalToUtc(solar.year, solar.month, solar.day, NOON, 0);
    const day = pillarAt(dayIndex(solar.year, solar.month, solar.day));
    const pillars = { ...yearAndMonth(utcMs), day, hour: null };
    return { ok: true, chart: { ...pillars, dayStem: day.stem, elements: elementWeights(pillars) } };
  }

  const { utcMs } = seoulLocalToUtc(solar.year, solar.month, solar.day, time.hour, time.minute);
  const corrected = correctedTime(utcMs);
  const zi = corrected.hour >= ZI_HOUR_START ? 1 : 0;
  const day = pillarAt(dayIndex(corrected.year, corrected.month, corrected.day) + zi);
  const pillars = { ...yearAndMonth(utcMs), day, hour: hourPillar(day.stem, corrected.hour) };
  return { ok: true, chart: { ...pillars, dayStem: day.stem, elements: elementWeights(pillars) } };
}
