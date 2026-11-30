// 엔진 정답 대조(#1414). 어긋나는 사례는 known-differences.json과 정확히 같아야 통과합니다.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  STEMS,
  computeChart,
  dayPillar,
  ipchunUtcMs,
  pillarText,
  tenGod,
  yearPillar,
  type BirthInput,
  type Chart,
  type Stem,
} from "../src/index.ts";
import { engineCases, parseDate, type BirthCase } from "./cases.ts";

interface KnownDifference {
  readonly id: string;
  readonly reason: string;
}
const knownDifferences = JSON.parse(
  readFileSync(new URL("./known-differences.json", import.meta.url), "utf8"),
) as readonly KnownDifference[];

function toInput(birth: BirthCase): BirthInput {
  const { year, month, day } = parseDate(birth.input.date);
  const [hour, minute] = birth.input.time?.split(":").map(Number) ?? [];
  return {
    calendar: birth.input.calendar,
    year,
    month,
    day,
    isLeapMonth: birth.input.is_leap_month,
    time: hour === undefined || minute === undefined ? null : { hour, minute },
  };
}

function summary(chart: Chart): object {
  return {
    pillars: {
      year: pillarText(chart.year),
      month: pillarText(chart.month),
      day: pillarText(chart.day),
      hour: chart.hour ? pillarText(chart.hour) : null,
    },
    elements: chart.elements,
  };
}

function expected(birth: BirthCase): object {
  return { pillars: birth.pillars, elements: birth.element_weights };
}

describe("엔진 정답 631건", () => {
  test("정답 표본 수", () => {
    expect(engineCases.births).toHaveLength(631);
  });

  test("어긋난 사례가 known-differences.json과 같음", () => {
    const mismatched = engineCases.births
      .filter((birth) => {
        const result = computeChart(toInput(birth));
        return !result.ok || JSON.stringify(summary(result.chart)) !== JSON.stringify(expected(birth));
      })
      .map((birth) => birth.id);
    expect(mismatched).toEqual(knownDifferences.map((difference) => difference.id));
  });

  const known = new Set(knownDifferences.map((difference) => difference.id));
  test.each(engineCases.births.filter((birth) => !known.has(birth.id)).map((birth) => [birth.id, birth] as const))(
    "%s",
    (_id, birth) => {
      const result = computeChart(toInput(birth));
      expect(result.ok).toBe(true);
      if (result.ok) expect(summary(result.chart)).toEqual(expected(birth));
    },
  );
});

describe("세운, 일진, 십성", () => {
  test.each(engineCases.seun.map((seun) => [seun.year, seun] as const))("세운 %i", (year, seun) => {
    expect(pillarText(yearPillar(year))).toBe(seun.pillar);
    const ipchun = Date.parse(seun.ipchun.replace(" ", "T").replace(" +09:00", "+09:00"));
    // 라이브러리 절입표는 분 단위입니다.
    expect(Math.abs(ipchunUtcMs(year) - ipchun)).toBeLessThan(60_000);
  });

  test("일진 77", () => {
    for (const { date, pillar } of engineCases.day_pillars) {
      const { year, month, day } = parseDate(date);
      expect(pillarText(dayPillar(year, month, day)), date).toBe(pillar);
    }
  });

  test("십성 100", () => {
    const isStem = (value: string): value is Stem => STEMS.some((stem) => stem === value);
    expect(engineCases.ten_gods).toHaveLength(100);
    for (const pair of engineCases.ten_gods) {
      if (!isStem(pair.day_stem) || !isStem(pair.other_stem)) throw new Error(JSON.stringify(pair));
      expect(tenGod(pair.day_stem, pair.other_stem), `${pair.day_stem}${pair.other_stem}`).toBe(pair.ten_god);
    }
  });
});
