/**
 * 사주 라이브러리(@fullstackfamily/manseryeok)를 부르는 유일한 곳입니다. 밖으로는 이 패키지 타입만 냅니다.
 *
 * * 12절 입절 시각: 라이브러리 표(한국 시각 UTC+9 고정, 분 단위)를 절대 시각으로 바꿉니다.
 *   엔진은 초 단위로 비교하므로 입절한 그 1분 안의 출생은 엔진과 다를 수 있습니다(1912~2050년 절 1,668개 중 836분).
 * * 음력: 라이브러리의 KASI 음력 표. 1912~2050년 50,770일이 엔진 한국 음력과 모두 같습니다.
 */
import { InvalidDateError, getSolarTermsByYear, lunarToSolar } from "@fullstackfamily/manseryeok";

/** 라이브러리 절입표와 음력 표가 있는 마지막 해. */
export const LIBRARY_LAST_YEAR = 2050;

const KST_OFFSET_MS = 9 * 3_600_000;

/** 寅월(입춘)부터 丑월(소한)까지 12절. */
const JIE_ORDER = ["立春", "驚蟄", "淸明", "立夏", "芒種", "小暑", "立秋", "白露", "寒露", "立冬", "大雪", "小寒"] as const;
type JieName = (typeof JIE_ORDER)[number];
/** 라이브러리 이름 표기가 바뀌어도 같은 절로 읽습니다. */
const JIE_ALIASES: Readonly<Record<string, JieName>> = { 惊蛰: "驚蟄", 清明: "淸明", 芒种: "芒種" };

interface Jie {
  readonly utcMs: number;
  /** 寅월 = 0 */
  readonly monthOrdinal: number;
  /** 이 절부터 시작하는 사주 해(입춘 기준). */
  readonly sajuYear: number;
}

function toJieName(name: string): JieName | null {
  const known = JIE_ORDER.find((jie) => jie === name);
  return known ?? JIE_ALIASES[name] ?? null;
}

const jieCache = new Map<number, readonly Jie[]>();

function jieOfYear(year: number): readonly Jie[] {
  const cached = jieCache.get(year);
  if (cached) return cached;
  const list: Jie[] = [];
  for (const term of getSolarTermsByYear(year)) {
    const name = toJieName(term.nameHanja);
    if (name === null) continue;
    const monthOrdinal = JIE_ORDER.indexOf(name);
    list.push({
      utcMs: Date.UTC(term.year, term.month - 1, term.day, term.hour, term.minute) - KST_OFFSET_MS,
      monthOrdinal,
      // 소한은 양력 1월이라 앞 해의 丑월입니다.
      sajuYear: name === "小寒" ? year - 1 : year,
    });
  }
  if (list.length !== JIE_ORDER.length) throw new Error(`solar terms of ${year}: ${list.length}`);
  list.sort((a, b) => a.utcMs - b.utcMs);
  jieCache.set(year, list);
  return list;
}

export interface SajuMonth {
  readonly sajuYear: number;
  readonly monthOrdinal: number;
}

/** 그 순간의 사주 해와 절월. `year`는 그 순간의 양력 해(한국 시각)입니다. */
export function sajuMonthAt(utcMs: number, year: number): SajuMonth {
  let current: Jie | null = null;
  for (const jie of [...jieOfYear(year - 1), ...jieOfYear(year)]) {
    if (jie.utcMs <= utcMs) current = jie;
  }
  if (current === null) throw new Error(`no solar term before ${new Date(utcMs).toISOString()}`);
  return { sajuYear: current.sajuYear, monthOrdinal: current.monthOrdinal };
}

/** 그해 입춘 순간(UTC). */
export function ipchunUtcMs(year: number): number {
  const ipchun = jieOfYear(year).find((jie) => jie.monthOrdinal === 0);
  if (!ipchun) throw new Error(`no ipchun in ${year}`);
  return ipchun.utcMs;
}

export interface SolarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** 한국 음력을 양력으로. 그해에 없는 윤달이나 날짜면 null입니다. */
export function koreanLunarToSolar(year: number, month: number, day: number, isLeapMonth: boolean): SolarDate | null {
  try {
    const { solar } = lunarToSolar(year, month, day, isLeapMonth);
    return { year: solar.year, month: solar.month, day: solar.day };
  } catch (error) {
    if (error instanceof InvalidDateError) return null;
    throw error;
  }
}
