// 시험 화면에서 고르는 리포트. nothingSpecial 앞의 것은 server가 실제로 만든 응답입니다.
// 나머지는 드문 경우를 보려고 견본을 고친 것이고, 거기에 적은 글은 원고가 아닙니다.
import beforeIpchun from "@examples/new-year-report-before-ipchun.json";
import busy from "@examples/new-year-report-busy.json";
import earth from "@examples/new-year-report-earth.json";
import july from "@examples/new-year-report-july.json";
import example from "@examples/new-year-report-me.json";
import noGoodLeft from "@examples/new-year-report-no-good-left.json";
import november from "@examples/new-year-report-november.json";
import overlap from "@examples/new-year-report-overlap.json";
import sameDates from "@examples/new-year-report-same-dates.json";
import sparse from "@examples/new-year-report-sparse.json";
import twoTags from "@examples/new-year-report-two-tags.json";
import type { Glance, GlanceGood, GlanceMonth, LuckLevel, NewYearReport, RenderedText, ReportTag } from "../src/report/types.ts";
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
  const left = <T extends GlanceMonth>(item: T): T | GlanceMonth => {
    if (item.end === undefined || item.end < day) return { text: words("남은 달에는 따로 꼽을 달이 없어요.") };
    return { ...item, ...(item.periods !== undefined && { periods: item.periods.filter(({ end }) => end >= day) }) };
  };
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
  const pastCount = remaining.filter(({ past }) => past).length;
  const promised = promise?.dates.filter((date) => date >= day) ?? [];
  return {
    ...report,
    ...(glance !== undefined && { glance: glanceOn(day, glance) }),
    months: remaining,
    ...(pastCount > 0 && { monthsAhead: words("남은 달은 벌여 놓은 일을 거두는 때예요. 새로 시작하기보다 하던 일을 끝내 보세요. 마무리한 일 하나가 다음 해의 밑천이 돼요.") }),
    ...(pastCount >= 3 && { monthsPast: words("2월에는 새 일이 들어왔고 7월에는 쉬어 가야 했어요. 그때 만난 사람을 남은 달에 다시 만나 보세요.") }),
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

/** 한 사람에게 함께 나오기 어려운 값을 모두 담음: 비슷한 달 셋, 다섯을 넘게 이어지는 때, 자리마다의 한마디 */
function withEverything(): NewYearReport {
  const { glance, tags = [], specialDays: { best, trip, promise, ...others } } = EXAMPLE;
  const [many, few, , last] = tags;
  if (glance === undefined || best === undefined || trip === undefined || promise === undefined || many === undefined || few === undefined || last === undefined) throw new Error("견본에 값이 모자람");
  const good: GlanceGood = {
    ...glance.good,
    periods: [{ start: "2027-02-04", end: "2027-03-05" }, { start: "2027-11-08", end: "2028-01-05" }],
    similar: {
      text: words("비슷하게 좋은 달이 셋이에요."),
      months: [
        { start: "2027-02-04", end: "2027-03-05", text: words("소개로 만난 사람이 일을 가져와요. 모임 하나에 나가 보세요.") },
        { start: "2027-11-08", end: "2027-12-07", text: words("해 온 일이 눈에 띄어요. 한 장으로 정리해 보여 주세요.") },
      ],
    },
  };
  const runs = (starts: readonly string[]): ReportTag => {
    const allPeriods = starts.map((month) => ({ start: `${month}-10`, end: `${month}-15` }));
    const [period] = allPeriods;
    return { ...without(last, "allDates"), kind: `run_${String(starts.length)}`, dates: [], count: { value: 6, unit: "day" }, ...(period !== undefined && { period }), allPeriods };
  };
  return {
    ...EXAMPLE,
    glance: { ...glance, good },
    specialDays: { ...others, best: { ...best, note: words("조심할 달 안에 든 날이라, 큰 약속은 하나만 잡아 보세요.") }, trip: { ...trip, note: words("조심할 달에 떠나는 여행이라, 하루는 일정을 비워 두세요.") }, promise: { ...promise, note: words("1월 1일은 쉬는 곳이 많으니 만날 곳이 여는지 먼저 물어보세요.") } },
    tags: [{ ...many, note: words("조심할 달에 드는 날은 짧게 끝나는 일부터 골라 보세요.") }, { ...few, allDates: few.allDates?.slice(0, 5) ?? [], count: { value: 5, unit: "day" } }, runs(["2027-03", "2027-06", "2027-10"]), runs(["2027-02", "2027-03", "2027-05", "2027-06", "2027-08", "2027-10", "2027-12"])],
  };
}

export const REPORTS = {
  early: EARLY,
  july: july.newYear as NewYearReport,
  november: november.newYear as NewYearReport,
  noGoodLeft: noGoodLeft.newYear as NewYearReport,
  earth: earth.newYear as NewYearReport,
  busy: busy.newYear as NewYearReport,
  overlap: overlap.newYear as NewYearReport,
  twoTags: twoTags.newYear as NewYearReport,
  sameDates: sameDates.newYear as NewYearReport,
  beforeIpchun: beforeIpchun.newYear as NewYearReport,
  sparse: sparse.newYear as NewYearReport,
  /** 2028년 2월 1일에 만든 리포트의 일부 */
  nothingSpecial: { ...madeOn("2028-02-01"), specialDays: {}, tags: [] },
  similar: withEverything(),
  noBest: { ...EARLY, specialDays: without(EARLY.specialDays, "best") },
  bestIn2028: withBest("2028-01-13"),
  /** 계약 1.22.0 전에 만든 리포트 */
  old: {
    ...without(EXAMPLE, "glance"),
    months: EXAMPLE.months.map((month) => without(month, "past")),
    calendar: without(EXAMPLE.calendar, "countsFrom"),
  },
} as const satisfies Readonly<Record<ReportKind, NewYearReport>>;

/** 좋은 달이 하나뿐인 리포트. 견본의 사람에게 비슷한 달이 있어도 뺍니다. */
export function withOneGoodMonth(): NewYearReport {
  const { glance } = EXAMPLE;
  if (glance === undefined) throw new Error("견본에 한눈에가 없음");
  return { ...EXAMPLE, glance: { ...glance, good: without(glance.good, "similar", "periods") } };
}
