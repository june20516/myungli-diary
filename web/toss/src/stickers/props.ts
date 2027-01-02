// 특별한 날과 본문의 장마다 놓이는 소품과 양의 자세. 짝은 design의 props.json이 기준입니다.
import { posesOf } from "@design/web/toss/story/picture.js";
import table from "@design/web/toss/story/props.json";
import { knownTags } from "../report/tags.ts";
import type { NewYearReport, ReportTag } from "../report/types.ts";

type Table = Readonly<Record<string, string>>;
const KINDS: Table = table.kinds;
const FAMILIES: Table = table.families;
const SHEEP = table.sheep as Readonly<Record<string, SheepPose>>;
const OTHERS = table.others as readonly SheepPose[];

export type Chapter = keyof typeof table.chapters;
export const CHAPTERS = table.chapters as Readonly<Record<Chapter, SheepPose>>;

export const BEST_PROP = table.best;
export const TRIP_PROP = table.trip;
export const THEME_PROP = "balloons";
export const PROMISE_PROP = table.promise;
/** 그달이 시작하는 달의 소품. start는 2027-02-04 모양입니다. */
export const monthProp = (start: string) => `month-${start.slice(5, 7)}`;

/** 모르는 종류이면 갈래의 소품, 갈래도 모르면 없습니다. */
export const propOf = ({ kind, family }: ReportTag): string | undefined => KINDS[kind] ?? FAMILIES[family];

/** 이름표마다 양의 자세. 첫머리와 본문에서 같은 이름표에 같은 양이 나옵니다. */
export function tagPoses(tags: readonly ReportTag[]): readonly SheepPose[] {
  return posesOf(tags.map(({ kind }) => SHEEP[kind]), OTHERS);
}

/** 약속의 날의 양. 수첩을 든 자세이고, 이름표가 이미 쓰면 다른 자세입니다. */
export function promisePose(tags: readonly ReportTag[]): SheepPose | undefined {
  return posesOf([...tagPoses(tags), "note"], OTHERS).at(-1);
}

/** 이 사람이 받은 소품 모두, 첫머리의 차례대로 */
export function receivedProps({ tags, specialDays: { promise, trip, best } }: NewYearReport): readonly string[] {
  return [...knownTags(tags).map(propOf), promise && PROMISE_PROP, trip && TRIP_PROP, best && BEST_PROP].filter((prop) => prop !== undefined);
}
