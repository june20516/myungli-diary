// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다(design README의 "첫머리").
import { calmOf } from "@design/web/toss/story/picture.js";
import { t } from "../copy/ko.ts";
import { glanceMonthName } from "../report/glance.tsx";
import { rarityCount } from "../report/report.tsx";
import { bestTitle } from "../report/special.tsx";
import { countText, knownTags, rarityText } from "../report/tags.ts";
import type { Glance, NewYearReport, RenderedText, ReportTag } from "../report/types.ts";
import { dayText, leadAndRest, periodText, plain, weekdayName } from "../report/words.ts";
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
}

const firstSentence = (text: RenderedText) => leadAndRest(text)?.lead ?? plain(text);

function tagScenes(tags: readonly ReportTag[]): readonly Scene[] {
  const poses = tagPoses(tags);
  return tags.flatMap((tag, index) => {
    const prop = propOf(tag);
    return prop === undefined ? [] : [{
      key: `tag-${tag.kind}`,
      picture: { kind: "tag", prop, sheep: poses[index], count: tag.count?.value } as const,
      calm: calmOf("tag", index),
      over: countText(tag),
      title: plain(tag.title),
      long: true,
      dates: tag.period === undefined ? tag.dates.map(dayText) : [periodText(tag.period)],
      line: firstSentence(tag.text),
      rare: rarityText(tag) ?? undefined,
    }];
  });
}

/** 가장 힘낼 달과 조심할 달. 그런 달이 없으면 뺍니다. */
function bigMonths(glance: Glance | undefined): readonly BigMonth[] {
  if (glance === undefined) return [];
  return (["good", "caution"] as const).flatMap((kind) => {
    const { start } = glance[kind];
    return start === undefined ? [] : [{ label: t(`toss-report.glance.item.label.${kind}`), name: glanceMonthName(start) }];
  });
}

export function scenesOf(name: string, report: NewYearReport): readonly Scene[] {
  const { headline, theme, specialDays: { best, trip }, tags, rarity, glance } = report;
  const scenes: readonly (Omit<Scene, "calm"> & { readonly calm?: number } | undefined)[] = [
    { key: "open", picture: { kind: "open" }, title: t("toss-report.cover.title", { name }), line: t("toss-report.cover.period.note") },
    { key: "theme", picture: { kind: "theme" }, over: t("toss-report.year.section.head"), title: plain(theme.title), long: true, line: firstSentence(headline) },
    ...tagScenes(knownTags(tags)),
    trip && { key: "trip", picture: { kind: "trip", direction: trip.direction }, over: t("toss-report.special.travel.title"), title: periodText(trip), line: firstSentence(trip.text) },
    best && { key: "best", picture: { kind: "best", prop: BEST_PROP, weekday: weekdayName(best.date) }, over: bestTitle(best), title: dayText(best.date), spoken: weekdayName(best.date), line: firstSentence(best.text) },
    rarity && { key: "rarity", picture: { kind: "rarity" }, over: t("toss-report.same.section.head"), title: rarityCount(rarity) },
    { key: "end", picture: { kind: "end", props: receivedProps(report) }, title: t("toss-story.end.title"), months: bigMonths(glance), line: t("toss-story.end.body") },
  ];
  return scenes.filter((scene) => scene !== undefined).map((scene) => ({ ...scene, calm: scene.calm ?? calmOf(scene.picture.kind) }));
}
