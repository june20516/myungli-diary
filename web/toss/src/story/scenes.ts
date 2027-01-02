// 리포트에서 첫머리의 장면을 고릅니다. 값이 없는 장면은 자리째 빠집니다(design README의 "첫머리").
import { calmOf } from "@design/web/toss/story/picture.js";
import { t } from "../copy/ko.ts";
import { bestDayInstead, glanceTime, monthNames } from "../report/glance.tsx";
import { rarityCount } from "../report/report.tsx";
import { knownTags, rarityText } from "../report/tags.ts";
import type { NewYearReport, Period, RenderedText, ReportTag } from "../report/types.ts";
import { countText, exceptText, joinedOf, nearest, type Dates } from "../report/when-words.ts";
import { bestTitle, madeOn, tagKey, whensOf, type Stretch, type When } from "../report/when.ts";
import { dayText, firstSentence, lengthOf, plain, weekdayName } from "../report/words.ts";
import { BEST_PROP, PROMISE_PROP, promisePose, propOf, receivedProps, tagPoses } from "../stickers/props.ts";

/** 크게 적는 달 하나 */
export interface BigMonth {
  /** 달의 흐름이 아니라 하루를 말하면 없습니다. */
  readonly flow?: "good" | "caution";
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
  /** 글, 또는 요일까지 적을 날짜 */
  readonly title: string | Stretch;
  /** 날짜가 아니라 문장인 제목은 조금 작습니다. */
  readonly long?: boolean;
  readonly dates?: readonly Dates[];
  /** 적은 기간에서 빠진 날 */
  readonly except?: string;
  /** 적은 날짜 뒤에 남은 횟수 */
  readonly datesLeft?: number;
  readonly months?: readonly BigMonth[];
  readonly line?: string;
  readonly rare?: string | undefined;
  /** 드문 정도가 어림한 값이라는 한마디 */
  readonly estimate?: string | undefined;
}

/** 드는 날이 여럿인 이름 하나. 소품이 드는 날의 수만큼 놓입니다. */
function daysScene(when: When, index: number, picture: { readonly prop: string; readonly sheep: SheepPose | undefined; readonly count: number | undefined }, text: RenderedText): Scene {
  const joined = joinedOf(when.stretches);
  // 때가 하나이거나 하나로 적으면 아래의 날짜가 말합니다.
  const over = when.stretches.length === 1 || joined !== null ? null : countText(when);
  const { shown, rest: datesLeft } = nearest(when);
  return {
    key: when.key,
    picture: { kind: "tag", ...picture, count: joined === null ? picture.count : undefined },
    calm: calmOf("tag", index),
    ...(over !== null && { over }),
    title: when.title,
    long: true,
    ...(joined === null ? { dates: shown, datesLeft } : { dates: [joined.period], except: exceptText(joined) }),
    line: firstSentence(text),
  };
}

/** 이름표마다 하나, 이어서 약속의 날. 이름과 날짜는 본문과 같은 목록(whensOf)에서 냅니다. */
function daysScenes(report: NewYearReport, tags: readonly ReportTag[]): readonly Scene[] {
  const { promise } = report.specialDays;
  const whens = new Map(whensOf(report, tags, madeOn(report)).map((when) => [when.key, when]));
  const poses = tagPoses(tags);
  // 어림한 값이라는 한마디는 비율이 처음 나오는 장면에서만 합니다(AQ13-R7).
  const firstRare = tags.find((tag) => rarityText(tag) !== null && propOf(tag) !== undefined && whens.has(tagKey(tag)));
  const ofTags = tags.flatMap((tag, index) => {
    const prop = propOf(tag);
    const rare = rarityText(tag);
    const when = whens.get(tagKey(tag));
    if (prop === undefined || when === undefined) return [];
    const scene = daysScene(when, index, { prop, sheep: poses[index], count: tag.count?.value }, tag.text);
    return [{ ...scene, ...(rare !== null && { rare }), ...(tag === firstRare && { estimate: t("toss-story.rarity.note") }) }];
  });
  const promised = whens.get("promise");
  if (promise === undefined || promised === undefined) return ofTags;
  return [...ofTags, daysScene(promised, tags.length, { prop: PROMISE_PROP, sheep: promisePose(tags), count: promise.dates.length }, promise.text)];
}

/** 힘낼 때와 조심할 때. 한눈에와 같은 이름과 달이고, 그런 달이 없으면 뺍니다. */
function bigMonths(report: NewYearReport): readonly BigMonth[] {
  const { glance, months } = report;
  if (glance === undefined) return [];
  const bestDay = bestDayInstead(report);
  const times = (["good", "caution"] as const).flatMap((kind) => {
    const { label, periods } = glanceTime(kind, glance, months);
    return periods.length === 0 ? [] : [{ label, flow: kind, name: periods.map((period) => monthNames(period, months)).join(", ") }];
  });
  return bestDay === undefined ? times : [{ label: t("toss-report.glance.item.label.bestDay"), name: dayText(bestDay) }, ...times];
}

const stretchOf = ({ start, end }: Period): Stretch => ({ start, end, length: lengthOf({ start, end }), isPast: false, inCaution: false });

export function scenesOf(name: string, report: NewYearReport): readonly Scene[] {
  const { headline, theme, specialDays: { best, trip }, tags, rarity } = report;
  const scenes: readonly (Omit<Scene, "calm"> & { readonly calm?: number } | undefined)[] = [
    { key: "open", picture: { kind: "open" }, title: t("toss-report.cover.title", { name }), line: t("toss-report.cover.period.note") },
    { key: "theme", picture: { kind: "theme" }, over: t("toss-report.year.section.head"), title: plain(theme.title), long: true, line: firstSentence(headline) },
    ...daysScenes(report, knownTags(tags)),
    trip && { key: "trip", picture: { kind: "trip", direction: trip.direction }, over: t("toss-report.special.travel.title"), title: stretchOf(trip), line: firstSentence(trip.text) },
    best && { key: "best", picture: { kind: "best", prop: BEST_PROP, weekday: weekdayName(best.date) }, over: bestTitle(best, report.calendar), title: stretchOf({ start: best.date, end: best.date }), line: firstSentence(best.text) },
    rarity && { key: "rarity", picture: { kind: "rarity" }, over: t("toss-report.same.section.head"), title: rarityCount(rarity), estimate: t("toss-story.rarity.note") },
    { key: "end", picture: { kind: "end", props: receivedProps(report) }, title: t("toss-story.end.title"), months: bigMonths(report), line: t("toss-story.end.body") },
  ];
  return scenes.filter((scene) => scene !== undefined).map((scene) => ({ ...scene, calm: scene.calm ?? calmOf(scene.picture.kind) }));
}
