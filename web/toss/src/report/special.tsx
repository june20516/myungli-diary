// 특별한 날: 가장 좋은 날, 여행, 사람마다 다른 이름표(0~4개), 약속의 날.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { BEST_GROUND, Band, TRIP_GROUND, tagGround } from "./band.tsx";
import { TagLines } from "./lines.tsx";
import { Read, Section } from "./text.tsx";
import { TAG_FAMILIES, type Day, type RenderedText, type ReportTag, type SpecialDays } from "./types.ts";
import { dayText, periodText, plain, weekdayName } from "./words.ts";

/** 원고에 이름이 있는 방향. 엔진은 다섯 방향만 냅니다(AQ8-R5). */
const DIRECTIONS = ["n", "e", "s", "w", "sw"] as const;

type Trip = NonNullable<SpecialDays["trip"]>;

function directionText({ direction }: Trip): string | null {
  const known = DIRECTIONS.find((name) => name === direction);
  return known === undefined ? null : t(`toss-report.special.travel.direction.label.${known}`);
}

export function tripText(trip: Trip): string {
  const direction = directionText(trip);
  return direction === null ? periodText(trip) : `${periodText(trip)}, ${direction}`;
}

/** 화면이 아는 갈래의 이름표만(계약 1.21.0). 전에 만든 리포트에는 tags가 없습니다. */
export function knownTags(tags: readonly ReportTag[] = []): readonly ReportTag[] {
  return tags.filter(({ family }) => TAG_FAMILIES.some((name) => name === family));
}

/** 28일 있어요, 32일 이어져요, 한 해 내내 */
export function countText({ count, period }: ReportTag): string {
  if (count === undefined) return t("toss-report.special.tag.count.label.year");
  const unit = count.unit === "month" ? "months" : period === undefined ? "times" : "days";
  return t(`toss-report.special.tag.count.label.${unit}`, { n: count.value });
}

/** 절반이 받는 것은 드물다고 하지 않습니다(AQ9-DS3). */
const RARE_FROM = 3;

export function rarityText({ rarity }: ReportTag): string | null {
  return rarity === undefined || rarity.oneIn < RARE_FROM ? null : t("toss-report.special.tag.rare.label", { n: rarity.oneIn.toLocaleString("ko") });
}

function Dates({ dates }: { readonly dates: readonly string[] }) {
  return <p className="dates3">{dates.map((date) => <span key={date}>{dayText(date)}</span>)}</p>;
}

function TagBand({ tag, index, days }: { readonly tag: ReportTag; readonly index: number; readonly days: readonly Day[] }) {
  const rarity = rarityText(tag);
  return (
    <Band ground={tagGround(index)}>
      <h3 className="big">{plain(tag.title)}</h3>
      <p className="facts">
        <span>{countText(tag)}</span>
        {rarity !== null && <span>{rarity}</span>}
      </p>
      <TagLines tag={tag} days={days} />
      {tag.dates.length > 0 && <Dates dates={tag.dates} />}
      {tag.period !== undefined && <p className="dates3">{periodText(tag.period)}</p>}
    </Band>
  );
}

function BestBand({ date }: { readonly date: string }) {
  return (
    <Band ground={BEST_GROUND}>
      <h3 className="name">{t("toss-report.special.best.title")}</h3>
      <p className="on-day"><span className="huge">{dayText(date)}</span> <span className="name">{weekdayName(date)}</span></p>
    </Band>
  );
}

function TripBand({ trip }: { readonly trip: Trip }) {
  const direction = directionText(trip);
  return (
    <Band ground={TRIP_GROUND}>
      <h3 className="name">{t("toss-report.special.travel.title")}</h3>
      <p className="big">{periodText(trip)}</p>
      {direction !== null && <p className="huge">{direction}</p>}
    </Band>
  );
}

export interface SpecialItem {
  readonly key: string;
  /** 색 띠. 약속의 날에는 없습니다. */
  readonly band: ReactNode;
  /** 흰 바탕의 제목과 날짜 */
  readonly head: ReactNode;
  readonly text: RenderedText;
}

/** 있는 것만, 화면의 차례대로. 화면과 파일이 함께 씁니다. */
export function specialItems({ best, trip, promise }: SpecialDays, tags: readonly ReportTag[], days: readonly Day[]): readonly SpecialItem[] {
  return [
    best && { key: "best", band: <BestBand date={best.date} />, head: null, text: best.text },
    trip && { key: "trip", band: <TripBand trip={trip} />, head: null, text: trip.text },
    ...tags.map((tag, index) => ({ key: `tag-${tag.kind}`, band: <TagBand tag={tag} index={index} days={days} />, head: null, text: tag.text })),
    promise && { key: "promise", band: null, head: <><h3 className="big">{t("toss-report.special.promise.title")}</h3><Dates dates={promise.dates} /></>, text: promise.text },
  ].filter((item) => item !== undefined);
}

export function SpecialPart({ items }: { readonly items: readonly SpecialItem[] }) {
  return (
    <div id="days">
      <h2 className="spoken">{t("toss-report.special.section.head")}</h2>
      {items.map(({ key, band, head, text }) => <Section key={key}>{band}<div className="text">{head}<div><Read text={text} /></div></div></Section>)}
    </div>
  );
}
