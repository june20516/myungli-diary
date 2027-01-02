// 특별한 날: 가장 좋은 날, 여행, 사람마다 다른 이름표(0~4개), 약속의 날. 하나도 없으면 장 전체가 빠집니다.
// 저마다 이름, 드는 날, 할 일 한 문장, 열두 달 판, 풀이의 차례입니다(V172).
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP, PROMISE_PROP, propOf, tagPoses } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head, tagGround, type HeadLook } from "./band.tsx";
import { SpokenDates, WhenBoard, whenMonths, type DateLook } from "./board.tsx";
import { rarityText } from "./tags.ts";
import { Section } from "./text.tsx";
import type { NewYearReport, Period, RenderedText, ReportTag } from "./types.ts";
import { cautionText, nextText, whenText } from "./when-words.ts";
import { cautionsOf, tagKey, whensOf, type When } from "./when.ts";
import { leadAndRest, plain } from "./words.ts";

export interface SpecialItem {
  readonly when: When;
  readonly head: HeadLook;
  readonly dates: DateLook;
  readonly sheep: ReactNode;
  readonly text: RenderedText;
  readonly note: RenderedText | undefined;
  readonly rarity: string | null;
}

/** 있는 것만, 화면의 차례대로 */
export function specialItems(report: NewYearReport, tags: readonly ReportTag[], today: string): readonly SpecialItem[] {
  const { best, trip, promise } = report.specialDays;
  const poses = tagPoses(tags);
  const looks = new Map<string, Omit<SpecialItem, "when">>([
    ...(best === undefined ? [] : [["best", { head: { cut: "best" }, dates: "film", sheep: <ChapterSheep chapter="best" prop={BEST_PROP} />, text: best.text, note: best.note, rarity: null }]] as const),
    ...(trip === undefined ? [] : [["trip", { head: { cut: "trip" }, dates: "film", sheep: <ChapterSheep chapter="trip" />, text: trip.text, note: trip.note, rarity: null }]] as const),
    ...tags.map((tag, index) => {
      const ground = tagGround(index);
      const sheep = <Stickers picture={{ kind: "chapter", sheep: poses[index] ?? "chew", prop: propOf(tag) }} moving={false} />;
      return [tagKey(tag), { head: { ground }, dates: { ground }, sheep, text: tag.text, note: tag.note, rarity: rarityText(tag) }] as const;
    }),
    ...(promise === undefined ? [] : [["promise", { head: { cut: "promise" }, dates: "ink", sheep: <Stickers picture={{ kind: "chapter", sheep: "note", prop: PROMISE_PROP }} moving={false} />, text: promise.text, note: promise.note, rarity: null }]] as const),
  ]);
  return whensOf(report, tags, today).flatMap((when) => {
    const look = looks.get(when.key);
    return look === undefined ? [] : [{ when, ...look }];
  });
}

/** 약속의 날이나 이름표가 드는 날 가운데 달력에서 무난한 날이 있는지(AQ10-S2). 있으면 둘의 기준이 다르다고 알립니다. */
export function meetsNeutral({ calendar: { days }, specialDays: { promise } }: NewYearReport, tags: readonly ReportTag[]): boolean {
  const special = new Set([...(promise?.dates ?? []), ...tags.flatMap(({ allDates = [] }) => allDates)]);
  return days.some(({ date, luckLevel }) => luckLevel === "neutral" && special.has(date));
}

export function SpecialTitle() {
  return <h2 className="big">{t("toss-report.special.section.head")}</h2>;
}

export function BasisNote() {
  return <p className="small quiet">{t("toss-report.special.basis.note")}</p>;
}

export function SpecialHead({ item: { when, head, sheep } }: { readonly item: SpecialItem }) {
  const time = whenText(when);
  return <Head {...head} sheep={sheep}><h3 className="big">{when.title}</h3>{time !== null && <p className="name">{time}</p>}</Head>;
}

/** 첫 문장은 그날에 할 일입니다(AQ12-WR1). 나눌 자리를 모르는 앞 리포트에서는 글 전체를 풀이 자리에 둡니다. */
export function SpecialTodo({ item: { text } }: { readonly item: SpecialItem }) {
  const split = leadAndRest(text);
  return split !== null && <p className="first">{split.lead}</p>;
}

/** 한마디가 조심할 달을 이미 말하는지. 앞 리포트에만 있고, 새 리포트에는 1월 1일의 한마디만 남습니다(AQ12-R4). */
const saysCaution = (note: RenderedText | undefined) => note !== undefined && plain(note).includes("조심할 달");

/** 드는 날이 조심할 때와 겹치면 판 바로 위에서 그 기간과 할 일을 한 번 말합니다(AQ12-R5). 한마디가 같은 말을 하면 뺍니다. */
export function CautionFirst({ item: { when, note }, cautions }: { readonly item: SpecialItem; readonly cautions: readonly Period[] }) {
  const text = saysCaution(note) ? null : cautionText(when.stretches, cautions);
  return text !== null && <p className="care-note">{text}</p>;
}

/** 풀이와 그날에만 붙는 한마디, 드문 정도 */
export function SpecialRead({ item: { text, note, rarity } }: { readonly item: SpecialItem }) {
  const rest = leadAndRest(text)?.rest ?? plain(text);
  return (
    <>
      {rest !== "" && <p className="rest">{rest}</p>}
      {note !== undefined && <p className="small quiet">{plain(note)}</p>}
      {rarity !== null && <p className="small quiet">{rarity}</p>}
    </>
  );
}

function WhenFigure({ item, report, today }: { readonly item: SpecialItem; readonly report: NewYearReport; readonly today: string }) {
  const { when, dates } = item;
  if (when.span === "year") return null;
  const next = nextText(when, today);
  return (
    <div className="when">
      {next !== null && <p className="next-day">{next}</p>}
      <CautionFirst item={item} cautions={cautionsOf(report)} />
      <WhenBoard when={when} months={whenMonths(when, madeOn(report))} look={dates} />
      <SpokenDates when={when} />
    </div>
  );
}

/** 리포트를 만든 날. 앞 리포트는 이 해의 첫날부터 셉니다. */
export const madeOn = ({ start, calendar: { countsFrom = start } }: NewYearReport) => countsFrom;

export function SpecialPart({ report, tags, items, today }: { readonly report: NewYearReport; readonly tags: readonly ReportTag[]; readonly items: readonly SpecialItem[]; readonly today: string }) {
  return (
    <div id="days">
      <Section><div className="text"><SpecialTitle /></div></Section>
      {items.map((item) => (
        <Section key={item.when.key} id={item.when.key}>
          <SpecialHead item={item} />
          <div className="text"><SpecialTodo item={item} /><WhenFigure item={item} report={report} today={today} /><SpecialRead item={item} /></div>
        </Section>
      ))}
      {meetsNeutral(report, tags) && <Section><div className="text"><BasisNote /></div></Section>}
    </div>
  );
}
