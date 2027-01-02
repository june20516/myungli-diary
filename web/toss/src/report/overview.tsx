// 특별한 날을 모아 보는 곳(V173). 종류별로는 이름마다 날짜를, 월별로는 고른 달의 날짜마다 이름을 적습니다.
import { boardOf, touches, type BoardMonth, type Piece } from "@design/web/toss/board/board.js";
import { useState } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP } from "../stickers/props.ts";
import { PropImage, Stickers } from "../stickers/stickers.tsx";
import { Head } from "./band.tsx";
import { PieceText } from "./board.tsx";
import type { SpecialItem } from "./special.tsx";
import { Section } from "./text.tsx";
import type { NewYearReport, Period } from "./types.ts";
import { cautionSentence, cautionText, stretchDays, stretchWeekdays } from "./when-words.ts";
import { cautionsOf, madeOn, type Stretch, type When } from "./when.ts";
import { dayText, monthTitle } from "./words.ts";

/** 여기까지는 드는 때를 모두 적고, 넘으면 가까운 것 몇만 적습니다. 모두는 풀이의 판에 있습니다. */
const WRITTEN = 6;
const NEAREST = 3;
/** 가장 많은 달이 이보다 많으면 몰린 달이 없는 것입니다. */
const BUSIEST_UP_TO = 3;

const isMany = ({ stretches }: When) => stretches.length > WRITTEN;

export function OverviewHead({ report }: { readonly report: NewYearReport }) {
  const from = madeOn(report);
  return (
    <Head cut="special" sheep={<Stickers picture={{ kind: "chapter", sheep: "star" }} moving={false} />}>
      <h2 className="big">{t("toss-report.special.section.head")}</h2>
      <p className="small">{from <= report.start ? t("toss-report.special.all.note.year") : t("toss-report.special.all.note.left", { date: dayText(from) })}</p>
    </Head>
  );
}

function StretchDate({ stretch }: { readonly stretch: Stretch }) {
  return <>{stretchDays(stretch)}<small>{stretchWeekdays(stretch)}</small></>;
}

/** 하나뿐인 날만 크게 적습니다. 여럿 가운데 하나가 크면 제일 좋은 날로 읽힙니다. */
function KindDates({ when }: { readonly when: When }) {
  const { span, stretches } = when;
  if (span === "year") return <p className="dates-line">{t("toss-report.special.tag.count.label.year")}</p>;
  const [only] = stretches;
  if (stretches.length === 1 && only !== undefined) return <p className="dates-line"><StretchDate stretch={only} /></p>;
  const ahead = stretches.filter(({ isPast }) => !isPast);
  const left = ahead.length > 0 ? ahead : stretches;
  const shown = isMany(when) ? left.slice(0, NEAREST) : left;
  const rest = left.length - shown.length;
  return (
    <p className={shown.some(({ length }) => length > 1) ? "after spans" : "after"}>
      {shown.map((stretch) => <span key={stretch.start}><StretchDate stretch={stretch} /></span>)}
      {rest > 0 && <span className="rest-count">{t("toss-report.special.all.count.label", { n: rest })}</span>}
    </p>
  );
}

/** 이름 하나의 소품, 이름, 날짜. 화면에서는 전체가 풀이로 가는 링크입니다. */
export function KindRow({ item: { when, prop }, isLink }: { readonly item: SpecialItem; readonly isLink: boolean }) {
  const inside = (
    <>
      {prop === undefined ? <span /> : <PropImage prop={prop} />}
      <div>
        <div className="name-row">
          <p className="name">{when.title}</p>
          {isLink && <span className="go">{t(`toss-report.special.all.more.cta.${isMany(when) ? "dates" : "read"}`)}</span>}
        </div>
        <KindDates when={when} />
      </div>
    </>
  );
  if (!isLink) return <div className="kind">{inside}</div>;
  return (
    <a href={`#${when.key}`} onClick={(event) => {
      // 앱의 주소가 # 뒤를 쓰므로 주소는 그대로 두고 옮겨만 갑니다.
      event.preventDefault();
      document.getElementById(when.key)?.scrollIntoView();
    }}>
      {inside}
    </a>
  );
}

/** 드문 것, 많은 것, 한 해 내내의 차례. 많은 것이 드문 것을 묻지 않게 합니다. */
export function rareFirst(items: readonly SpecialItem[]): readonly SpecialItem[] {
  const rank = ({ when }: SpecialItem) => (when.span === "year" ? 2 : isMany(when) ? 1 : 0);
  return items.toSorted((a, b) => rank(a) - rank(b));
}

/** 드는 날이 조심할 때와 겹치면 그 기간과 할 일 */
export function KindsCaution({ items, cautions }: { readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[] }) {
  const text = cautionText(items.flatMap(({ when }) => when.stretches), cautions);
  return text !== null && <p className="care-note">{text}</p>;
}

function ByKind({ items, cautions }: { readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[] }) {
  return (
    <>
      <KindsCaution items={items} cautions={cautions} />
      <ul className="blocks">{rareFirst(items).map((item) => <li key={item.when.key}><KindRow item={item} isLink /></li>)}</ul>
    </>
  );
}

/** 만든 날이 든 달부터 */
export function specialMonths(items: readonly SpecialItem[], from: string): readonly BoardMonth[] {
  return boardOf(from, items.map(({ when }) => ({ id: when.key, runs: when.stretches }))).filter(({ gone }) => !gone);
}

interface Group {
  readonly caution: Period | undefined;
  readonly pieces: readonly Piece[];
}
/** 조심할 때에 드는 날은 이어져 있어 한 묶음입니다. */
function groupsOf(pieces: readonly Piece[], cautions: readonly Period[]): readonly Group[] {
  return pieces.reduce<readonly Group[]>((groups, piece) => {
    const caution = cautions.find((period) => touches(piece, [period]));
    const last = groups.at(-1);
    return last !== undefined && last.caution === caution
      ? [...groups.slice(0, -1), { caution, pieces: [...last.pieces, piece] }]
      : [...groups, { caution, pieces: [piece] }];
  }, []);
}

function PieceList({ pieces, titles }: { readonly pieces: readonly Piece[]; readonly titles: ReadonlyMap<string, string> }) {
  return (
    <dl>
      {pieces.map((piece) => (
        <div key={`${piece.start} ${piece.end}`}>
          <dt><PieceText piece={piece} unit="일" /></dt>
          <dd>{piece.ids.map((id) => <span key={id}>{titles.get(id)}</span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 한 달의 날짜와 이름 모두 */
export function MonthDays({ month: { key, pieces }, items, cautions }: { readonly month: BoardMonth; readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[] }) {
  const titles = new Map(items.map(({ when }) => [when.key, when.title]));
  return (
    <>
      <h3 className="big">{monthTitle(key)}</h3>
      {pieces.length === 0 && <p className="name">{t("toss-report.special.all.none.label.month")}</p>}
      {groupsOf(pieces, cautions).map(({ caution, pieces: group }) => {
        const list = <PieceList key={group[0]?.start} pieces={group} titles={titles} />;
        return caution === undefined ? list : <div key={group[0]?.start} className="care-group"><p className="care-note">{cautionSentence([caution])}</p>{list}</div>;
      })}
    </>
  );
}

/** 날짜가 가장 많은 달. 여러 달이 같으면 몰린 달이 없습니다. */
export function busiestMonths(months: readonly BoardMonth[]): readonly BoardMonth[] {
  const most = Math.max(0, ...months.map(({ pieces }) => pieces.length));
  const busiest = months.filter(({ pieces }) => pieces.length === most);
  return most > 0 && busiest.length <= BUSIEST_UP_TO ? busiest : [];
}

function MonthButton({ month: { key, month, pieces }, hasBest, pressed, onPick }: { readonly month: BoardMonth; readonly hasBest: boolean; readonly pressed: boolean; readonly onPick: () => void }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onPick}>
      {key === "2028-01" && <small>2028년</small>}
      {month}월
      {pieces.length === 0 && <small>{t("toss-report.special.all.none.label.cell")}</small>}
      {hasBest && <PropImage prop={BEST_PROP} alt={t("toss-report.special.all.month.best.label")} />}
    </button>
  );
}

function ByMonth({ items, cautions, from, today }: { readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[]; readonly from: string; readonly today: string }) {
  const months = specialMonths(items, from);
  const [picked, setPicked] = useState(today.slice(0, 7));
  const shown = months.find(({ key }) => key === picked) ?? months[0];
  const bestMonth = items.find(({ when }) => when.kind === "best")?.when.stretches[0]?.start.slice(0, 7);
  const busiest = busiestMonths(months);
  return (
    <div className="month-panel">
      <div className="month-row">
        {months.map((month) => <MonthButton key={month.key} month={month} hasBest={month.key === bestMonth} pressed={month === shown} onPick={() => { setPicked(month.key); }} />)}
      </div>
      {bestMonth !== undefined && <p className="small best-key"><PropImage prop={BEST_PROP} />{t("toss-report.special.all.month.best.label")}</p>}
      {busiest.length > 0 && <p className="small">{t("toss-report.special.all.month.most.label", { months: busiest.map(({ key }) => monthTitle(key)).join(", ") })}</p>}
      <div className="month-days" aria-live="polite">{shown !== undefined && <MonthDays month={shown} items={items} cautions={cautions} />}</div>
    </div>
  );
}

const VIEWS = ["kind", "month"] as const;

export function Overview({ report, items, today }: { readonly report: NewYearReport; readonly items: readonly SpecialItem[]; readonly today: string }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("kind");
  const cautions = cautionsOf(report);
  return (
    <Section>
      <OverviewHead report={report} />
      <div className="text">
        <div className="views">
          {VIEWS.map((one) => <button key={one} type="button" aria-pressed={one === view} onClick={() => { setView(one); }}>{t(`toss-report.special.all.view.label.${one}`)}</button>)}
        </div>
        {view === "kind" ? <ByKind items={items} cautions={cautions} /> : <ByMonth items={items} cautions={cautions} from={madeOn(report)} today={today} />}
      </div>
    </Section>
  );
}
