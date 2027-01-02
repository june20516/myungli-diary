// 특별한 날: 가장 좋은 날, 여행, 사람마다 다른 이름표(0~4개), 약속의 날. 하나도 없으면 장 전체가 빠집니다.
// 목록을 본 다음에 읽는 곳이라 목록에 없던 까닭부터 시작합니다(V180). 할 일과 드는 날은 모아 보는 곳에 있습니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP, PROMISE_PROP, TRIP_PROP, promisePose, propOf, tagPoses } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { ChapterSheep, Head, filmLook, tagCut, type HeadLook } from "./band.tsx";
import { JumpLink } from "./jump.tsx";
import { CareNote, entryId, inNameOrder } from "./overview.tsx";
import { rarityText } from "./tags.ts";
import { Section } from "./text.tsx";
import type { NewYearReport, Period, RenderedText, ReportTag } from "./types.ts";
import { cautionsMet, exceptText, joinedOf, nextText, whenText } from "./when-words.ts";
import { cautionsOf, tagKey, whensOf, type When } from "./when.ts";
import { dayNumber, leadAndRest, monthTitle, plain, weekdayName } from "./words.ts";

export interface SpecialItem {
  readonly when: When;
  readonly head: HeadLook;
  readonly sheep: ReactNode;
  readonly prop: string | undefined;
  readonly text: RenderedText;
  readonly note: RenderedText | undefined;
  readonly rarity: string | null;
}

/** 있는 것만, 화면의 차례대로 */
export function specialItems(report: NewYearReport, tags: readonly ReportTag[], today: string): readonly SpecialItem[] {
  const { best, trip, promise } = report.specialDays;
  const poses = tagPoses(tags);
  const looks = new Map<string, Omit<SpecialItem, "when">>([
    ...(best === undefined ? [] : [["best", { head: { cut: "best" }, sheep: <ChapterSheep chapter="best" prop={BEST_PROP} />, prop: BEST_PROP, text: best.text, note: best.note, rarity: null }]] as const),
    ...(trip === undefined ? [] : [["trip", { head: { cut: "trip" }, sheep: <ChapterSheep chapter="trip" />, prop: TRIP_PROP, text: trip.text, note: trip.note, rarity: null }]] as const),
    ...tags.map((tag, index) => {
      const sheep = <Stickers picture={{ kind: "chapter", sheep: poses[index] ?? "chew", prop: propOf(tag) }} moving={false} />;
      return [tagKey(tag), { head: { cut: tagCut(index) }, sheep, prop: propOf(tag), text: tag.text, note: tag.note, rarity: rarityText(tag) }] as const;
    }),
    ...(promise === undefined ? [] : [["promise", { head: { cut: "promise" }, sheep: <Stickers picture={{ kind: "chapter", sheep: promisePose(tags) ?? "note", prop: PROMISE_PROP }} moving={false} />, prop: PROMISE_PROP, text: promise.text, note: promise.note, rarity: null }]] as const),
  ]);
  return whensOf(report, tags, today).flatMap((when) => {
    const look = looks.get(when.key);
    return look === undefined ? [] : [{ when, ...look }];
  });
}

/** 특별한 날 하나하나의 풀이가 시작되는 곳의 제목 */
export function ReadingsTitle() {
  return <h2 className="big">{t("toss-report.special.readings.head")}</h2>;
}

/** 일력 한 장. 2028년이면 달 앞에 해가 붙습니다. */
function DayPage({ date }: { readonly date: string }) {
  return <p className="day-page"><span>{monthTitle(date.slice(0, 7))}</span> <b>{dayNumber({ date })}<span className="spoken">일</span></b> <span>{weekdayName(date)}</span></p>;
}

/** 모두 25번. 날짜는 모아 보는 곳에 있어, 누르면 그 이름으로 갑니다(AQ14-R4). */
function CountLink({ itemKey, count }: { readonly itemKey: string; readonly count: string }) {
  const label = [count, t("toss-report.special.section.head"), t("toss-report.special.all.way.label.todo")].join(", ");
  return <JumpLink to={entryId(itemKey)} className="link" label={label}>{count}</JumpLink>;
}

/** 파일에는 누를 것이 없습니다. */
export function SpecialHead({ item: { when, head, sheep }, hasLink = false }: { readonly item: SpecialItem; readonly hasLink?: boolean }) {
  const [first] = when.stretches;
  if (when.kind === "best" && first !== undefined) {
    const { className, style } = filmLook("special");
    return <div className={`head ${className} best-head`} style={style}><h3 className="big">{when.title}</h3><DayPage date={first.start} />{sheep}</div>;
  }
  const time = whenText(when);
  const joined = joinedOf(when.stretches);
  const isCount = when.stretches.length > 1 && joined === null;
  return (
    <Head {...head} sheep={sheep}>
      <h3 className="big">{when.title}</h3>
      {time !== null && <p className="name">{hasLink && isCount ? <CountLink itemKey={when.key} count={time} /> : time}</p>}
      {joined !== null && <p className="small">{exceptText(joined)}</p>}
    </Head>
  );
}

/** 한마디가 조심할 달을 이미 말하는지. 앞 리포트에만 있고, 새 리포트에는 1월 1일의 한마디만 남습니다(AQ12-R4). */
const saysCaution = (note: RenderedText | undefined) => note !== undefined && plain(note).includes("조심할 달");

/** 때가 하나인 이름에만, 그날이 드는 조심할 때의 기간을 적습니다(V180). 한마디가 같은 말을 하면 뺍니다. */
export function CautionSpan({ item: { when, note }, cautions }: { readonly item: SpecialItem; readonly cautions: readonly Period[] }) {
  const met = when.stretches.length !== 1 || saysCaution(note) ? [] : cautionsMet(when.stretches, cautions);
  return met.length > 0 && <CareNote cautions={met} />;
}

/** 첫 문장(할 일)을 뺀 풀이. 나눌 자리를 모르거나 한 문장뿐인 앞 리포트에서는 글 전체입니다. */
function readingOf(text: RenderedText): string {
  const rest = leadAndRest(text)?.rest ?? "";
  return rest === "" ? plain(text) : rest;
}

/** 까닭, 그날에만 붙는 한마디, 가장 가까운 날, 조심할 때, 드문 정도. 파일은 오늘을 몰라 가까운 날이 없습니다. */
export function SpecialRead({ item, cautions, today }: { readonly item: SpecialItem; readonly cautions: readonly Period[]; readonly today?: string }) {
  const { when, text, note, rarity } = item;
  const next = today === undefined ? null : nextText(when, today);
  return (
    <>
      <p className="rest">{readingOf(text)}</p>
      {note !== undefined && <p className="small quiet">{plain(note)}</p>}
      {next !== null && <p className="next-day">{next}</p>}
      <CautionSpan item={item} cautions={cautions} />
      {rarity !== null && <p className="small quiet">{rarity}</p>}
    </>
  );
}

/** 차례는 모아 보는 곳의 목록과 같습니다. */
export function ReadingsPart({ report, items, today }: { readonly report: NewYearReport; readonly items: readonly SpecialItem[]; readonly today: string }) {
  return (
    <>
      <Section><div className="text"><ReadingsTitle /></div></Section>
      {inNameOrder(items).map((item) => (
        <Section key={item.when.key} id={item.when.key}>
          <SpecialHead item={item} hasLink />
          <div className="text"><SpecialRead item={item} cautions={cautionsOf(report)} today={today} /></div>
        </Section>
      ))}
    </>
  );
}
