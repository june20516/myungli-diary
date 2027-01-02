// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다(design README의 "첫머리").
import { calmOf } from "@design/web/toss/story/picture.js";
import { t } from "../copy/ko.ts";
import { bestDayInstead, glanceTime, monthNames } from "../report/glance.tsx";
import { rarityCount } from "../report/report.tsx";
import { knownTags, rarityText } from "../report/tags.ts";
import type { NewYearReport, ReportTag } from "../report/types.ts";
import { countText } from "../report/when-words.ts";
import { bestTitle, tagKey, whensOf } from "../report/when.ts";
import { dayText, firstSentence, periodText, plain, weekdayName } from "../report/words.ts";
import { BEST_PROP, propOf, receivedProps, tagPoses } from "../stickers/props.ts";

/** 크게 적는 달 하나 */
export interface BigMonth {
  readonly label: string;
  readonly name: string;
}

export interface Scene {
  readonly key: string;
  readonly picture: StickerPicture;
  /** 바탕의 옅기 */
  readonly calm: number;
  /** 제목 위의 작은 글 */
  readonly over?: string;
  readonly title: string;
  /** 스티커에만 적힌 말. 화면 낭독기가 제목에 이어 읽습니다. */
  readonly spoken?: string;
  /** 날짜가 아니라 문장인 제목은 조금 작습니다. */
  readonly long?: boolean;
  readonly dates?: readonly string[];
  readonly months?: readonly BigMonth[];
  readonly line?: string;
  readonly rare?: string | undefined;
  /** 드문 정도가 어림한 값이라는 한마디 */
  readonly estimate?: string | undefined;
}

function tagScenes(report: NewYearReport, tags: readonly ReportTag[]): readonly Scene[] {
  const whens = new Map(whensOf(report, tags, "").map((when) => [when.key, when]));
  const poses = tagPoses(tags);
  return tags.flatMap((tag, index) => {
    const prop = propOf(tag);
    const rare = rarityText(tag);
    const when = whens.get(tagKey(tag));
    const over = when === undefined ? null : countText(when);
    return prop === undefined ? [] : [{
      key: tagKey(tag),
      picture: { kind: "tag", prop, sheep: poses[index], count: tag.count?.value } as const,
      calm: calmOf("tag", index),
      ...(over !== null && { over }),
      title: plain(tag.title),
      long: true,
      dates: tag.period === undefined ? tag.dates.map(dayText) : [periodText(tag.period)],
      line: firstSentence(tag.text),
      ...(rare !== null && { rare, estimate: t("toss-story.rarity.note") }),
    }];
  });
}

/** 힘낼 때와 조심할 때. 한눈에와 같은 이름과 달이고, 그런 달이 없으면 뺍니다. */
function bigMonths(report: NewYearReport): readonly BigMonth[] {
  const { glance, months } = report;
  if (glance === undefined) return [];
  const bestDay = bestDayInstead(report);
  const times = (["good", "caution"] as const).flatMap((kind) => {
    const { label, periods } = glanceTime(kind, glance, months);
    return periods.length === 0 ? [] : [{ label, name: periods.map((period) => monthNames(period, months)).join(", ") }];
  });
  return bestDay === undefined ? times : [{ label: t("toss-report.glance.item.label.bestDay"), name: dayText(bestDay) }, ...times];
}

export function scenesOf(name: string, report: NewYearReport): readonly Scene[] {
  const { headline, theme, specialDays: { best, trip }, tags, rarity } = report;
  const scenes: readonly (Omit<Scene, "calm"> & { readonly calm?: number } | undefined)[] = [
    { key: "open", picture: { kind: "open" }, title: t("toss-report.cover.title", { name }), line: t("toss-report.cover.period.note") },
    { key: "theme", picture: { kind: "theme" }, over: t("toss-report.year.section.head"), title: plain(theme.title), long: true, line: firstSentence(headline) },
    ...tagScenes(report, knownTags(tags)),
    trip && { key: "trip", picture: { kind: "trip", direction: trip.direction }, over: t("toss-report.special.travel.title"), title: periodText(trip), line: firstSentence(trip.text) },
    best && { key: "best", picture: { kind: "best", prop: BEST_PROP, weekday: weekdayName(best.date) }, over: bestTitle(best, report.calendar), title: dayText(best.date), spoken: weekdayName(best.date), line: firstSentence(best.text) },
    rarity && { key: "rarity", picture: { kind: "rarity" }, over: t("toss-report.same.section.head"), title: rarityCount(rarity), estimate: t("toss-story.rarity.note") },
    { key: "end", picture: { kind: "end", props: receivedProps(report) }, title: t("toss-story.end.title"), months: bigMonths(report), line: t("toss-story.end.body") },
  ];
  return scenes.filter((scene) => scene !== undefined).map((scene) => ({ ...scene, calm: scene.calm ?? calmOf(scene.picture.kind) }));
}
