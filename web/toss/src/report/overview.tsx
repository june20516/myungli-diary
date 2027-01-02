// 특별한 날을 모아 보는 곳(V173). 종류별로는 이름마다 날짜를, 월별로는 고른 달의 날짜마다 이름을 적습니다.
import { boardOf, touches, type BoardMonth, type Piece } from "@design/web/toss/board/board.js";
import { Fragment, useState } from "react";
import { t } from "../copy/ko.ts";
import { BEST_PROP, monthProp } from "../stickers/props.ts";
import { PropImage, Stickers } from "../stickers/stickers.tsx";
import { Head } from "./band.tsx";
import { PieceText, StretchDate } from "./board.tsx";
import { MonthSign } from "./cells.tsx";
import type { SpecialItem } from "./special.tsx";
import { Section } from "./text.tsx";
import type { NewYearReport, Period } from "./types.ts";
import { cautionsMet, daysInMonth, stretchDays, stretchText, stretchesLeft } from "./when-words.ts";
import { cautionsOf, madeOn, type Stretch, type When } from "./when.ts";
import { dayText, groupByMonth, isNextYear, monthOf, monthTitle } from "./words.ts";

/** 여기까지는 날짜마다 요일을 적습니다. 넘으면 달로 묶고 요일을 뺍니다. */
const WITH_WEEKDAYS = 6;
/** 한 달에 이만큼 들면 한 줄에 한 달만 놓습니다. 두 달씩이면 날짜가 줄을 꺾습니다. */
const CROWDED = 5;

const isMany = ({ stretches }: When) => stretches.length > WITH_WEEKDAYS;

export function OverviewHead({ report }: { readonly report: NewYearReport }) {
  const from = madeOn(report);
  return (
    <Head cut="special" sheep={<Stickers picture={{ kind: "chapter", sheep: "star" }} moving={false} />}>
      <h2 className="big">{t("toss-report.special.section.head")}</h2>
      <p className="small">{from <= report.start ? t("toss-report.special.all.note.year") : t("toss-report.special.all.note.left", { date: dayText(from) })}</p>
    </Head>
  );
}

/** 달로 묶은 날짜: 2월 14, 26일 */
function MonthDates({ stretches }: { readonly stretches: readonly Stretch[] }) {
  const months = groupByMonth(stretches.map(({ start, end }) => ({ date: start, start, end })));
  return (
    <dl className={months.some(({ days }) => days.length >= CROWDED) ? "month-dates one" : "month-dates"}>
      {months.map(({ key, days }) => (
        <div key={key}>
          <dt>{isNextYear(`${key}-01`) && <small>{key.slice(0, 4)}년</small>}{monthOf(`${key}-01`)}월</dt>
          <dd>{days.map((day, index) => <Fragment key={day.date}>{index > 0 && " "}<span>{daysInMonth(day)}{index < days.length - 1 ? "," : "일"}</span></Fragment>)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 남은 날을 접지 않고 모두 적습니다(AQ12-R10). 하나뿐인 날만 크게 적습니다. 여럿 가운데 하나가 크면 제일 좋은 날로 읽힙니다. */
function KindDates({ when }: { readonly when: When }) {
  const { span, stretches } = when;
  if (span === "year") return <p className="dates-line">{t("toss-report.special.tag.count.label.year")}</p>;
  const [only] = stretches;
  if (stretches.length === 1 && only !== undefined) return <p className="dates-line"><StretchDate stretch={only} /></p>;
  const left = stretchesLeft(when);
  if (isMany(when)) return <MonthDates stretches={left} />;
  // 이어진 날과 해가 붙는 날은 길어서 넓은 칸에 놓습니다.
  const isLong = left.some(({ start, length }) => length > 1 || isNextYear(start));
  return (
    <p className={isLong ? "after spans" : "after"}>
      {left.map((stretch) => <span key={stretch.start}><StretchDate stretch={stretch} /></span>)}
    </p>
  );
}

/** 이름 하나의 소품, 이름, 날짜. 화면에서는 전체가 풀이로 가는 링크입니다. */
export function KindRow({ item: { when, prop }, isLink }: { readonly item: SpecialItem; readonly isLink: boolean }) {
  const inside = (
    <>
      {prop === undefined ? <span className="prop" /> : <PropImage prop={prop} />}
      <div>
        <div className="name-row">
          <p className="name">{when.title}</p>
          {isLink && <span className="go">{t("toss-report.special.all.more.cta.read")}</span>}
        </div>
        <KindDates when={when} />
      </div>
    </>
  );
  if (!isLink) return <div className="blocks"><div>{inside}</div></div>;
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
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** 겹칠 때 무엇을 따르는지. 리포트에서 한 번만 말합니다(AQ12-R8). */
export function OverlapRule() {
  return <p className="rule">{t("toss-report.special.rule.body")}</p>;
}

/** 조심할 때의 표시와 기간, 그때 좋은 날을 쓰는 법 */
export function CareNote({ cautions }: { readonly cautions: readonly Period[] }) {
  return (
    <div className="care-note">
      <p className="name"><MonthSign tone="caution" />{t("toss-report.glance.item.label.cautionMany")} <span>{cautions.map(stretchDays).join(", ")}</span></p>
      <p>{t("toss-report.special.when.less.note")}</p>
    </div>
  );
}

/** 모은 날 가운데 조심할 때와 겹치는 것이 있으면 그 기간 모두 */
export const kindsCautions = (items: readonly SpecialItem[], cautions: readonly Period[]) => cautionsMet(items.flatMap(({ when }) => when.stretches), cautions);

function ByKind({ items, cautions }: { readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[] }) {
  const met = kindsCautions(items, cautions);
  return (
    <>
      <ul className="blocks">{rareFirst(items).map((item) => <li key={item.when.key}><KindRow item={item} isLink /></li>)}</ul>
      {met.length > 0 && <CareNote cautions={met} />}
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

function PieceList({ pieces, items }: { readonly pieces: readonly Piece[]; readonly items: readonly SpecialItem[] }) {
  return (
    <dl>
      {pieces.map((piece) => (
        <div key={`${piece.start} ${piece.end}`}>
          <dt><PieceText piece={piece} unit="일" /></dt>
          <dd>{items.filter(({ when }) => piece.ids.includes(when.key)).map(({ when, prop }) => <span key={when.key}>{prop !== undefined && <PropImage prop={prop} />}{when.title}</span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 한 달의 날짜와 이름 모두. 조심할 때가 다음 달로 이어지면 묶음 끝에 언제까지인지 적습니다. */
export function MonthDays({ month: { key, pieces }, items, cautions }: { readonly month: BoardMonth; readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[] }) {
  return groupsOf(pieces, cautions).map(({ caution, pieces: group }) => {
    const list = <PieceList key={group[0]?.start} pieces={group} items={items} />;
    return caution === undefined ? list : (
      <div key={group[0]?.start} className="care-group">
        <CareNote cautions={[caution]} />
        {list}
        {caution.end.slice(0, 7) > key && <p className="small">{t("toss-report.special.when.less.until.label", { date: dayText(caution.end) })}</p>}
      </div>
    );
  });
}

function MonthButton({ month: { key, month, pieces }, bestText, pressed, onPick }: { readonly month: BoardMonth; readonly bestText: string | undefined; readonly pressed: boolean; readonly onPick: () => void }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onPick}>
      {isNextYear(`${key}-01`) && <small>{key.slice(0, 4)}년</small>}
      {month}월
      {pieces.length === 0 && <small>{t("toss-report.special.all.none.label.cell")}</small>}
      {bestText !== undefined && <PropImage prop={BEST_PROP} alt={bestText} />}
    </button>
  );
}

function ByMonth({ items, cautions, from, today }: { readonly items: readonly SpecialItem[]; readonly cautions: readonly Period[]; readonly from: string; readonly today: string }) {
  const months = specialMonths(items, from);
  const [picked, setPicked] = useState(today.slice(0, 7));
  const shown = months.find(({ key }) => key === picked) ?? months[0];
  const best = items.find(({ when }) => when.kind === "best")?.when.stretches[0];
  const bestText = best && t("toss-report.special.all.month.best.label", { date: stretchText(best) });
  const hasBest = ({ key }: BoardMonth) => key === best?.start.slice(0, 7);
  return (
    <div className="month-panel">
      <div className="month-row">
        {months.map((month) => <MonthButton key={month.key} month={month} bestText={hasBest(month) ? bestText : undefined} pressed={month === shown} onPick={() => { setPicked(month.key); }} />)}
      </div>
      {bestText !== undefined && <p className="small best-key"><PropImage prop={BEST_PROP} /><span>{bestText}</span></p>}
      {shown !== undefined && (
        <div className="month-days" aria-live="polite">
          <div className="month-title"><h3 className="big">{monthTitle(shown.key)}</h3><Stickers picture={{ kind: "alone", prop: monthProp(shown.key) }} moving={false} /></div>
          {shown.pieces.length === 0 ? <p className="name">{t("toss-report.special.all.month.none.body")}</p> : <MonthDays month={shown} items={items} cautions={cautions} />}
        </div>
      )}
    </div>
  );
}

const VIEWS = ["kind", "month"] as const;

export function Overview({ report, items, today }: { readonly report: NewYearReport; readonly items: readonly SpecialItem[]; readonly today: string }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("kind");
  const cautions = cautionsOf(report);
  return (
    <Section id="days">
      <OverviewHead report={report} />
      <div className="text">
        <OverlapRule />
        <div className="views">
          {VIEWS.map((one) => <button key={one} type="button" aria-pressed={one === view} onClick={() => { setView(one); }}>{t(`toss-report.special.all.view.label.${one}`)}</button>)}
        </div>
        {view === "kind" ? <ByKind items={items} cautions={cautions} /> : <ByMonth items={items} cautions={cautions} from={madeOn(report)} today={today} />}
      </div>
    </Section>
  );
}
