// 하루의 등급 넷의 이름과 표시. 한 해의 선, 달력, 첫 화면의 견본, 파일이 함께 씁니다.
import { t } from "../copy/ko.ts";
import { LevelMark } from "./lines.tsx";
import type { LuckLevel } from "./types.ts";

export const LEVELS = [["very_good", "veryGood"], ["good", "good"], ["neutral", "neutral"], ["caution", "caution"]] as const satisfies readonly (readonly [LuckLevel, string])[];
type LevelKey = (typeof LEVELS)[number][1];

const keyOf = (level: LuckLevel): LevelKey => LEVELS.find(([name]) => name === level)?.[1] ?? "neutral";
const levelName = (level: LuckLevel) => t(`toss-report.level.label.${keyOf(level)}`);
/** 아주 잘 풀림 42일 */
export const levelCount = (level: LuckLevel, n: number | string) => t(`toss-report.calendar.legend.label.${keyOf(level)}`, { n });

export function LevelTone({ level }: { readonly level: LuckLevel }) {
  return <p className="tone small"><LevelMark level={level} />{levelName(level)}</p>;
}

/** 무난한 날은 표시가 없는 것과 같아 적지 않습니다. */
const NAMED = ["very_good", "good", "caution"] as const satisfies readonly LuckLevel[];

export function LevelNames() {
  return <p className="key">{NAMED.map((level) => <span key={level}><LevelMark level={level} />{levelName(level)}</span>)}</p>;
}

/** 날짜 달력의 칸과 같은 모습의 작은 칸 */
export function Cell({ level }: { readonly level: LuckLevel }) {
  return <i className={`cell cell-${level}`} aria-hidden="true" />;
}

/** 날짜 달력의 범례 */
export function CellNames() {
  return <p className="key small">{NAMED.map((level) => <span key={level}><Cell level={level} />{levelName(level)}</span>)}</p>;
}
