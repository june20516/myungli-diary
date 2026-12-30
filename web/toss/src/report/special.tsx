// 특별한 날: 가장 좋은 날, 여행, 사람마다 다른 이름표(0~4개), 약속의 날. 하나도 없으면 장 전체가 빠집니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP, propOf, tagPoses } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head, tagGround } from "./band.tsx";
import { FoundDates } from "./found-dates.tsx";
import { TagLines } from "./lines.tsx";
import { countText, rarityText, periodsOf, writtenTimes } from "./tags.ts";
import { PeriodTitle, Read, Section } from "./text.tsx";
import type { NewYearReport, RenderedText, ReportTag, SpecialDays } from "./types.ts";
import { dayText, isNextYear, periodText, plain, weekdayName } from "./words.ts";

/** 원고에 이름이 있는 방향. 엔진은 다섯 방향만 냅니다(AQ8-R5). */
const DIRECTIONS = ["n", "e", "s", "w", "sw"] as const;

type Best = NonNullable<SpecialDays["best"]>;
type Trip = NonNullable<SpecialDays["trip"]>;

function directionText({ direction }: Trip): string | null {
  const known = DIRECTIONS.find((name) => name === direction);
  return known === undefined ? null : t(`toss-report.special.travel.direction.label.${known}`);
}

/** 해가 바뀐 뒤의 날이거나(AQ10-R1) 늦게 만들어 남은 날에서만 고른 날이면(AQ11-WB3) 제목에서 2027년을 말하지 않습니다. */
export function bestTitle({ date }: Best, { countsFrom = "", days }: NewYearReport["calendar"]): string {
  const madeLate = days[0] !== undefined && days[0].date < countsFrom;
  return t(madeLate || isNextYear(date) ? "toss-report.special.best.next.title" : "toss-report.special.best.title");
}

function Chips({ texts }: { readonly texts: readonly string[] }) {
  return texts.length > 0 && <p className="chips">{texts.map((text) => <span key={text}>{text}</span>)}</p>;
}

function BestHead({ best, title }: { readonly best: Best; readonly title: string }) {
  return (
    <Head cut="best" sheep={<ChapterSheep chapter="best" prop={BEST_PROP} />}>
      <h3 className="name">{title}</h3>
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

/** 드는 날이나 때. 일부만 적었으면 고른 까닭을 붙입니다. */
export function TagDates({ tag, withReason = false }: { readonly tag: ReportTag; readonly withReason?: boolean }) {
  const { texts, picked } = writtenTimes(tag);
  return <><Chips texts={texts} />{withReason && picked !== null && <p className="small quiet">{t(`toss-report.special.tag.pick.note.${picked}`)}</p>}</>;
}

/** 파일에는 누를 것이 없어 모두 적습니다. */
export function AllTagDates({ tag }: { readonly tag: ReportTag }) {
  return tag.allDates === undefined ? <Chips texts={tag.period === undefined ? tag.dates.map(dayText) : periodsOf(tag).map(periodText)} /> : <FoundDates dates={tag.allDates} />;
}

export interface SpecialItem {
  readonly key: string;
  readonly head: ReactNode;
  /** 머리 아래, 풀이 위에 놓이는 그림과 날짜 */
  readonly figure?: ReactNode;
  readonly text: RenderedText;
  readonly note?: RenderedText | undefined;
}

/** 있는 것만, 화면의 차례대로. 이름표의 날짜는 화면과 파일이 다르게 적습니다. */
export function specialItems({ calendar, specialDays: { best, trip, promise } }: NewYearReport, tags: readonly ReportTag[], datesOf: (tag: ReportTag) => ReactNode): readonly SpecialItem[] {
  const poses = tagPoses(tags);
  return [
    best && { key: "best", head: <BestHead best={best} title={bestTitle(best, calendar)} />, text: best.text, note: best.note },
    trip && { key: "trip", head: <TripHead trip={trip} />, text: trip.text, note: trip.note },
    ...tags.map((tag, index) => ({
      key: `tag-${tag.kind}`, head: <TagHead tag={tag} index={index} pose={poses[index] ?? "chew"} />, figure: <><TagLines tag={tag} days={calendar.days} />{datesOf(tag)}</>, text: tag.text, note: tag.note,
    })),
    promise && { key: "promise", head: null, figure: <><h3 className="big">{t("toss-report.special.promise.title")}</h3><Chips texts={promise.dates.map(dayText)} /></>, text: promise.text, note: promise.note },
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

/** 풀이와, 그날에만 붙는 한마디 */
export function SpecialText({ item: { text, note } }: { readonly item: SpecialItem }) {
  return <><div><Read text={text} /></div>{note !== undefined && <p className="small quiet">{plain(note)}</p>}</>;
}

export function SpecialPart({ title, items }: { readonly title: ReactNode; readonly items: readonly SpecialItem[] }) {
  return (
    <div id="days">
      <Section><div className="text">{title}</div></Section>
      {items.map((item) => <Section key={item.key}>{item.head}<div className="text">{item.figure}<SpecialText item={item} /></div></Section>)}
    </div>
  );
}
