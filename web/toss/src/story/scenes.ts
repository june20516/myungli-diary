// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다.
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import { knownTags, tripText } from "../report/special.tsx";
import type { NewYearReport, ReportTag } from "../report/types.ts";
import { dayText, periodText, plain, weekdayText } from "../report/words.ts";

/** 특별한 날마다 하나씩 받는 소품. 이름표는 갈래(family)가 소품을 정합니다. */
export type Prop = "best" | "trip" | (string & {});

export interface Scene {
  readonly kind: "open" | "theme" | "trip" | "best" | "tag" | "rarity" | "end";
  readonly key: string;
  /** 제목 위의 작은 글 */
  readonly over?: string;
  readonly title: string;
  readonly line?: string;
  /** 이 장면에 붙는 소품. 마지막 장면에는 받은 것이 모두 모입니다. */
  readonly props: readonly Prop[];
}

/** 고른 날 셋까지나 이어지는 기간. 한 해를 말하면 없습니다. */
function whenText({ dates, period }: ReportTag): string | undefined {
  if (period !== undefined) return periodText(period);
  return dates.length === 0 ? undefined : dates.map(dayText).join(", ");
}

function tagScene(tag: ReportTag): Scene {
  const line = whenText(tag);
  return { kind: "tag", key: `tag-${tag.kind}`, title: plain(tag.title), ...(line !== undefined && { line }), props: [tag.family] };
}

export function scenesOf(name: string, { headline, theme, specialDays: { best, trip }, tags, rarity }: NewYearReport): readonly Scene[] {
  const themeTitle = plain(theme.title);
  const special: readonly Scene[] = [
    best && { kind: "best" as const, key: "best", over: t("toss-report.special.best.title"), title: weekdayText(best.date), props: ["best"] },
    trip && { kind: "trip" as const, key: "trip", over: t("toss-report.special.travel.title"), title: tripText(trip), props: ["trip"] },
    ...knownTags(tags).map(tagScene),
  ].filter((scene) => scene !== undefined);
  return [
    { kind: "open", key: "open", title: t("toss-report.cover.title", { name }), props: [] },
    { kind: "theme", key: "theme", over: t("toss-report.year.section.head"), title: themeTitle, line: plain(headline), props: [] },
    ...special,
    ...(rarity === undefined ? [] : [{ kind: "rarity" as const, key: "rarity", over: t("toss-report.same.section.head"), title: rarityCount(rarity), props: [] }]),
    { kind: "end", key: "end", title: themeTitle, props: special.flatMap(({ props }) => props) },
  ];
}
