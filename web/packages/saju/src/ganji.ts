import { BRANCHES, STEMS, type Branch, type Pillar, type Stem } from "./types.ts";

const DAY_MS = 86_400_000;
/** 1970-01-01의 일진 순번(辛巳, 甲子 = 0). */
const EPOCH_DAY_INDEX = 17;

const mod = (value: number, base: number): number => ((value % base) + base) % base;

export function stemAt(index: number): Stem {
  const stem = STEMS[mod(index, 10)];
  if (stem === undefined) throw new Error(`stem index ${index}`);
  return stem;
}

export function branchAt(index: number): Branch {
  const branch = BRANCHES[mod(index, 12)];
  if (branch === undefined) throw new Error(`branch index ${index}`);
  return branch;
}

export const stemIndex = (stem: Stem): number => STEMS.indexOf(stem);
export const branchIndex = (branch: Branch): number => BRANCHES.indexOf(branch);

/** 60갑자 순번(甲子 = 0)의 기둥. */
export function pillarAt(index: number): Pillar {
  return { stem: stemAt(index), branch: branchAt(index) };
}

/** "甲子"처럼 두 글자. */
export const pillarText = (pillar: Pillar): string => pillar.stem + pillar.branch;

/** 양력 날짜의 60갑자 순번. 날짜 자체만 보고 시각이나 절기는 보지 않습니다. */
export function dayIndex(year: number, month: number, day: number): number {
  const days = Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
  return mod(days + EPOCH_DAY_INDEX, 60);
}

/** 그 날짜의 일진(현지 정오 기준과 같음). */
export const dayPillar = (year: number, month: number, day: number): Pillar => pillarAt(dayIndex(year, month, day));

/** 입춘으로 시작하는 해의 연주. 1984년이 甲子입니다. */
export const yearPillar = (year: number): Pillar => pillarAt(year - 4);

/** 연간과 절월 순번(寅월 = 0)으로 월주(五虎遁). */
export function monthPillar(yearStem: Stem, monthOrdinal: number): Pillar {
  const firstStem = (stemIndex(yearStem) % 5) * 2 + 2;
  return { stem: stemAt(firstStem + monthOrdinal), branch: branchAt(2 + monthOrdinal) };
}

/** 일간과 보정 시각의 시(0~23)로 시주(五鼠遁). 23시는 子시이고 일간은 이미 다음 날 것이어야 합니다. */
export function hourPillar(dayStem: Stem, hour: number): Pillar {
  const branch = Math.floor(mod(hour + 1, 24) / 2);
  return { stem: stemAt((stemIndex(dayStem) % 5) * 2 + branch), branch: branchAt(branch) };
}
