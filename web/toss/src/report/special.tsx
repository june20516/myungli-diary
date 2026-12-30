// 특별한 날: 가장 좋은 날, 여행, 사람마다 다른 이름표(0~4개), 약속의 날. 하나도 없으면 장 전체가 빠집니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP, propOf, tagPoses } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head, tagGround } from "./band.tsx";
import { TagLines } from "./lines.tsx";
import { countText, rarityText } from "./tags.ts";
import { PeriodTitle, Read, Section } from "./text.tsx";
import type { Day, NewYearReport, RenderedText, ReportTag, SpecialDays } from "./types.ts";
import { dayText, isNextYear, periodText, plain, weekdayName } from "./words.ts";

/** 원고에 이름이 있는 방향. 엔진은 다섯 방향만 냅니다(AQ8-R5). */
const DIRECTIONS = ["n", "e", "s", "w", "sw"] as const;

type Best = NonNullable<SpecialDays["best"]>;
type Trip = NonNullable<SpecialDays["trip"]>;

function directionText({ direction }: Trip): string | null {
  const known = DIRECTIONS.find((name) => name === direction);
  return known === undefined ? null : t(`toss-report.special.travel.direction.label.${known}`);
}

/** 해가 바뀐 뒤의 날이면 제목에서 2027년을 말하지 않습니다(AQ10-R1). */
export const bestTitle = ({ date }: Best) => t(isNextYear(date) ? "toss-report.special.best.next.title" : "toss-report.special.best.title");

function Chips({ texts }: { readonly texts: readonly string[] }) {
  return texts.length > 0 && <p className="chips">{texts.map((text) => <span key={text}>{text}</span>)}</p>;
}

function BestHead({ best }: { readonly best: Best }) {
  return (
    <Head cut="best" sheep={<ChapterSheep chapter="best" prop={BEST_PROP} />}>
      <h3 className="name">{bestTitle(best)}</h3>
      <p className="big">{dayText(best.date)}</p>
      <p className="name">{weekdayName(best.date)}</p>
    </Head>
  );
}

function TripHead({ trip }: { readonly trip: Trip }) {
  const direction = directionText(trip);
  return (
    <Head cut="trip" sheep={<ChapterSheep chapter="trip" />}>
      <h3 className="name">{t("toss-report.special.travel.title")}</h3>
      <p className="big"><PeriodTitle period={trip} /></p>
      {direction !== null && <p className="name">{direction}</p>}
    </Head>
  );
}

export function TagHead({ tag, index, pose }: { readonly tag: ReportTag; readonly index: number; readonly pose: SheepPose }) {
  const rarity = rarityText(tag);
  return (
    <Head ground={tagGround(index)} sheep={<Stickers picture={{ kind: "chapter", sheep: pose, prop: propOf(tag) }} moving={false} />}>
      <h3 className="big">{plain(tag.title)}</h3>
      <p className="name">{countText(tag)}</p>
      {rarity !== null && <p className="small">{rarity}</p>}
    </Head>
  );
}

export function TagDates({ tag }: { readonly tag: ReportTag }) {
  return <Chips texts={tag.period === undefined ? tag.dates.map(dayText) : [periodText(tag.period)]} />;
}

export interface SpecialItem {
  readonly key: string;
  readonly head: ReactNode;
  /** 머리 아래, 풀이 위에 놓이는 그림과 날짜 */
  readonly figure?: ReactNode;
  readonly text: RenderedText;
}

/** 있는 것만, 화면의 차례대로. 이름표의 날짜는 화면과 파일이 다르게 적습니다. */
export function specialItems({ best, trip, promise }: SpecialDays, tags: readonly ReportTag[], days: readonly Day[], datesOf: (tag: ReportTag) => ReactNode): readonly SpecialItem[] {
  const poses = tagPoses(tags);
  return [
    best && { key: "best", head: <BestHead best={best} />, text: best.text },
    trip && { key: "trip", head: <TripHead trip={trip} />, text: trip.text },
    ...tags.map((tag, index) => ({
      key: `tag-${tag.kind}`, head: <TagHead tag={tag} index={index} pose={poses[index] ?? "chew"} />, figure: <><TagLines tag={tag} days={days} />{datesOf(tag)}</>, text: tag.text,
    })),
    promise && { key: "promise", head: null, figure: <><h3 className="big">{t("toss-report.special.promise.title")}</h3><Chips texts={promise.dates.map(dayText)} /></>, text: promise.text },
  ].filter((item) => item !== undefined);
}

/** 약속의 날이나 이름표가 드는 날 가운데 달력에서 무난한 날이 있는지(AQ10-S2) */
function meetsNeutral({ calendar: { days }, specialDays: { promise } }: NewYearReport, tags: readonly ReportTag[]): boolean {
  const special = new Set([...(promise?.dates ?? []), ...tags.flatMap(({ allDates = [] }) => allDates)]);
  return days.some(({ date, luckLevel }) => luckLevel === "neutral" && special.has(date));
}

/** 특별한 날의 제목과, 달력과 기준이 다르다는 한 줄(실제로 다를 때만) */
export function SpecialTitle({ report, tags }: { readonly report: NewYearReport; readonly tags: readonly ReportTag[] }) {
  return (
    <>
      <h2 className="big">{t("toss-report.special.section.head")}</h2>
      {meetsNeutral(report, tags) && <p className="small quiet">{t("toss-report.special.basis.note")}</p>}
    </>
  );
}

export function SpecialPart({ title, items }: { readonly title: ReactNode; readonly items: readonly SpecialItem[] }) {
  return (
    <div id="days">
      <Section><div className="text">{title}</div></Section>
      {items.map(({ key, head, figure, text }) => <Section key={key}>{head}<div className="text">{figure}<div><Read text={text} /></div></div></Section>)}
    </div>
  );
}
