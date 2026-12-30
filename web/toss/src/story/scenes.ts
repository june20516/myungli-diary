// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다(design README의 "첫머리").
import { t } from "../copy/ko.ts";
import { rarityCount } from "../report/report.tsx";
import { countText, knownTags, rarityText } from "../report/special.tsx";
import type { NewYearReport, RenderedText, ReportTag } from "../report/types.ts";
import { dayText, leadAndRest, periodText, plain, weekdayName } from "../report/words.ts";
import { BEST_PROP, poseOf, propOf, receivedProps } from "../stickers/props.ts";

export interface Scene {
  readonly key: string;
  readonly picture: StickerPicture;
  /** 제목 위의 작은 글 */
  readonly over?: string;
  readonly title: string;
  /** 스티커에만 적힌 말. 화면 낭독기가 제목에 이어 읽습니다. */
  readonly spoken?: string;
  /** 날짜가 아니라 문장인 제목은 조금 작습니다. */
  readonly long?: boolean;
  readonly dates?: readonly string[];
  readonly line?: string;
  readonly rare?: string | undefined;
}

const firstSentence = (text: RenderedText) => leadAndRest(text)?.lead ?? plain(text);

function tagScene(tag: ReportTag): Scene | undefined {
  const prop = propOf(tag);
  if (prop === undefined) return undefined;
  return {
    key: `tag-${tag.kind}`,
    picture: { kind: "tag", prop, sheep: poseOf(tag), count: tag.count?.value },
    over: countText(tag),
    title: plain(tag.title),
    long: true,
    dates: tag.period === undefined ? tag.dates.map(dayText) : [periodText(tag.period)],
    line: firstSentence(tag.text),
    rare: rarityText(tag) ?? undefined,
  };
}

export function scenesOf(name: string, report: NewYearReport): readonly Scene[] {
  const { headline, theme, specialDays: { best, trip }, tags, rarity } = report;
  const scenes: readonly (Scene | undefined)[] = [
    { key: "open", picture: { kind: "open" }, title: t("toss-report.cover.title", { name }), line: t("toss-report.cover.period.note") },
    { key: "theme", picture: { kind: "theme" }, over: t("toss-report.year.section.head"), title: plain(theme.title), long: true, line: firstSentence(headline) },
    ...knownTags(tags).map(tagScene),
    trip && { key: "trip", picture: { kind: "trip", direction: trip.direction }, over: t("toss-report.special.travel.title"), title: periodText(trip), line: firstSentence(trip.text) },
    best && { key: "best", picture: { kind: "best", prop: BEST_PROP, weekday: weekdayName(best.date) }, over: t("toss-report.special.best.title"), title: dayText(best.date), spoken: weekdayName(best.date), line: firstSentence(best.text) },
    rarity && { key: "rarity", picture: { kind: "rarity" }, over: t("toss-report.same.section.head"), title: rarityCount(rarity) },
    { key: "end", picture: { kind: "end", props: receivedProps(report) }, title: t("toss-story.end.title"), line: t("toss-story.end.body") },
  ];
  return scenes.filter((scene) => scene !== undefined);
}
