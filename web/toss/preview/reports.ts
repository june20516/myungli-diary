// 시험 화면에서 고르는 리포트. 견본 응답을 만든 날에 맞게 줄여, 늦게 산 사람이 받는 모습을 봅니다.
// 진짜 값은 server가 정합니다. 여기의 글은 자리를 보려는 것이라 원고가 아닙니다.
import example from "@examples/new-year-report-me.json";
import type { Glance, LuckLevel, NewYearReport, RenderedText, ReportTag } from "../src/report/types.ts";
import type { ReportKind } from "./report-kinds.ts";

const EXAMPLE = example.newYear as NewYearReport;
const words = (text: string): RenderedText => ({ segments: [{ text }] });

/** 값이 없는 필드는 응답에 이름도 없습니다. */
function without<T extends object, K extends keyof T>(value: T, ...keys: readonly K[]): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) Reflect.deleteProperty(copy, key);
  return copy;
}

/** 한눈에의 달이 이미 지났으면 server는 달 없이 글만 줍니다. */
function glanceOn(day: string, { good, caution, remember }: Glance): Glance {
  const left = (item: Glance["good"]) => (item.end !== undefined && item.end < day ? { text: words("남은 달에는 따로 꼽을 달이 없어요.") } : item);
  return { good: left(good), caution: left(caution), remember };
}

function remainingTag(tag: ReportTag, madeOn: string): ReportTag {
  if (tag.allDates === undefined) return tag;
  const allDates = tag.allDates.filter((date) => date >= madeOn);
  return { ...tag, allDates, dates: allDates.slice(0, 3), count: { value: allDates.length, unit: "day" } };
}

function madeOn(day: string, report: NewYearReport = EXAMPLE): NewYearReport {
  const { glance, months, calendar, specialDays: { best, trip, promise, sameName }, tags = [], topics } = report;
  const remaining = months.map((month) => (month.end < day ? { ...without(month, "meeting"), past: true, text: words("챙길 일이 많았던 달이에요. 그만큼 애쓰셨어요.") } : month));
  const count = (level: LuckLevel) => calendar.days.filter(({ date, luckLevel }) => date >= day && luckLevel === level).length;
  const promised = promise?.dates.filter((date) => date >= day) ?? [];
  return {
    ...report,
    ...(glance !== undefined && { glance: glanceOn(day, glance) }),
    months: remaining,
    topics: topics.map((topic) => ({ ...topic, notableMonths: topic.notableMonths.filter(({ end }) => end >= day) })),
    calendar: { ...calendar, countsFrom: day, counts: { veryGood: count("very_good"), good: count("good"), neutral: count("neutral"), caution: count("caution") } },
    specialDays: {
      ...(best !== undefined && best.date >= day && { best }),
      ...(trip !== undefined && trip.start >= day && { trip }),
      ...(promise !== undefined && promised.length > 0 && { promise: { ...promise, dates: promised } }),
      ...(sameName !== undefined && sameName.date >= day && { sameName }),
    },
    tags: tags.map((tag) => remainingTag(tag, day)).filter(({ allDates }) => allDates?.length !== 0),
  };
}

/** 견본은 리포트의 해가 시작하기 전에 만든 것입니다. */
const EARLY = EXAMPLE;

function withBest(date: string): NewYearReport {
  const { best } = EXAMPLE.specialDays;
  if (best === undefined) throw new Error("견본에 가장 좋은 날이 없음");
  return { ...EARLY, specialDays: { ...EARLY.specialDays, best: { ...best, date } } };
}

export const REPORTS = {
  early: EARLY,
  july: madeOn("2027-07-01"),
  november: madeOn("2027-11-15"),
  /** 2028년 2월 1일에 만든 리포트의 일부 */
  nothingSpecial: { ...madeOn("2028-02-01"), specialDays: {}, tags: [] },
  noBest: { ...EARLY, specialDays: without(EARLY.specialDays, "best") },
  bestIn2028: withBest("2028-01-13"),
  /** 계약 1.22.0 전에 만든 리포트 */
  old: {
    ...without(EXAMPLE, "glance"),
    months: EXAMPLE.months.map((month) => without(month, "past")),
    calendar: without(EXAMPLE.calendar, "countsFrom"),
  },
} as const satisfies Readonly<Record<ReportKind, NewYearReport>>;
