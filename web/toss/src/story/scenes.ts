// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다.
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import { tripText } from "../report/special.tsx";
import type { NewYearReport } from "../report/types.ts";
import { plain, weekdayText } from "../report/words.ts";

export type SceneKind = "open" | "theme" | "trip" | "best" | "rarity" | "end";

export interface Scene {
  readonly kind: SceneKind;
  /** 제목 위의 작은 글 */
  readonly over?: string;
  readonly title: string;
  readonly line?: string;
}

export function scenesOf(name: string, { headline, theme, specialDays: { best, trip }, rarity }: NewYearReport): readonly Scene[] {
  const themeTitle = plain(theme.title);
  const scenes: readonly (Scene | undefined)[] = [
    { kind: "open", title: t("toss-report.cover.title", { name }) },
    { kind: "theme", over: t("toss-report.year.section.head"), title: themeTitle, line: plain(headline) },
    trip && { kind: "trip", over: t("toss-report.special.travel.title"), title: tripText(trip) },
    best && { kind: "best", over: t("toss-report.special.best.title"), title: weekdayText(best.date) },
    rarity && { kind: "rarity", over: t("toss-report.same.section.head"), title: rarityCount(rarity) },
    { kind: "end", title: themeTitle },
  ];
  return scenes.filter((scene) => scene !== undefined);
}
