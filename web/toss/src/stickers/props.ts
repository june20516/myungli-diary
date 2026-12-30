// 특별한 날마다 받는 소품과 양의 자세. 짝은 design의 props.json이 기준입니다.
import table from "@design/web/toss/story/props.json";
import { knownTags } from "../report/special.tsx";
import type { NewYearReport, ReportTag } from "../report/types.ts";

type Table = Readonly<Record<string, string>>;
const KINDS: Table = table.kinds;
const FAMILIES: Table = table.families;
const SHEEP = table.sheep as Readonly<Record<string, SheepPose>>;

export const BEST_PROP = table.best;
export const TRIP_PROP = table.trip;

/** 모르는 종류이면 갈래의 소품, 갈래도 모르면 없습니다. */
export const propOf = ({ kind, family }: ReportTag): string | undefined => KINDS[kind] ?? FAMILIES[family];
export const poseOf = ({ kind }: ReportTag): SheepPose | undefined => SHEEP[kind];

/** 이 사람이 받은 소품 모두: 이름표, 여행, 가장 좋은 날 */
export function receivedProps({ tags, specialDays: { trip, best } }: NewYearReport): readonly string[] {
  return [...knownTags(tags).map(propOf), trip && TRIP_PROP, best && BEST_PROP].filter((prop) => prop !== undefined);
}
