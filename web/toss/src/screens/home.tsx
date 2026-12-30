import people from "@design/web/toss/sample_days.json";
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { EMPTY_ENTRY, fromPerson } from "../birth/entry.ts";
import { t } from "../copy/ko.ts";
import { Banner, SupportMail } from "../parts/basics.tsx";
import { ReportRow } from "../parts/report-row.tsx";
import type { LuckLevel } from "../report/types.ts";
import { YearLines } from "../report/lines.tsx";
import { SheepStage } from "../stickers/stickers.tsx";
import { readDraft } from "../purchase/draft.ts";
import { useApp } from "../state/app-state.tsx";

const LETTERS: Readonly<Record<string, LuckLevel>> = { a: "very_good", b: "good", c: "neutral", d: "caution" };
const LEVEL_CLASS: Readonly<Record<LuckLevel, string>> = { very_good: "lv-a", good: "lv-b", neutral: "", caution: "lv-d" };

const SAMPLES = people.slice(0, 3).map(({ born, days }) => ({
  year: Number(born.slice(0, 4)),
  month: Number(born.slice(5, 7)),
  levels: [...days].map((letter) => LETTERS[letter] ?? "neutral"),
}));

const [INSIDE_PERSON] = SAMPLES;
/** 담긴 것의 예시 인물(1997년 4월생)의 달의 흐름. 시작하는 달과 흐름(a 좋음, c 보통, d 조심). */
const SAMPLE_MONTHS = [[2, "a"], [3, "a"], [4, "d"], [5, "c"], [6, "c"], [7, "d"], [8, "c"], [9, "c"], [10, "c"], [11, "a"], [12, "a"], [1, "c"]] as const;
const LEGEND = [{ item: "veryGood", look: "lv-a" }, { item: "good", look: "lv-b" }, { item: "caution", look: "lv-d" }] as const;
const DAY_MS = 86_400_000;
const OCTOBER_START = (Date.UTC(2027, 9, 1) - Date.UTC(2027, 1, 4)) / DAY_MS;
const LEGAL_URL = "https://myungli-diary.app/legal/";
const NOTICES = ["keep", "download", "refund", "time", "reference"] as const;
const RECENT = 2;

function Opening() {
  return (
    <header className="film opening">
      <SheepStage kind="home" />
      <h1 className="hero">{t("toss-home.hero.title")}</h1>
    </header>
  );
}

function Sample() {
  const [chosen, setChosen] = useState(0);
  const levels = SAMPLES[chosen]?.levels ?? [];
  return (
    <div className="cover">
      <YearLines levels={levels} />
      <p className="note caption" id="sample-caption">{t("toss-home.sample.caption")}</p>
      <div className="people" role="group" aria-labelledby="sample-caption">
        {SAMPLES.map(({ year, month }, index) => (
          <button key={year} type="button" aria-pressed={index === chosen} onClick={() => { setChosen(index); }}>
            {t("toss-home.sample.person.label", { year, month })}
          </button>
        ))}
      </div>
    </div>
  );
}

function InsideItem({ item, children }: { readonly item: "year" | "months" | "calendar" | "days" | "same"; readonly children?: ReactNode }) {
  return <li><h3 className="subtitle">{t(`toss-home.inside.item.title.${item}`)}</h3><p className="read-s">{t(`toss-home.inside.item.body.${item}`)}</p>{children}</li>;
}

function Inside() {
  const october = INSIDE_PERSON?.levels.slice(OCTOBER_START, OCTOBER_START + 31) ?? [];
  return (
    <section>
      <h2 className="title">{t("toss-home.inside.head")}</h2>
      <p className="note under">{t("toss-home.inside.note", { year: INSIDE_PERSON?.year ?? "", month: INSIDE_PERSON?.month ?? "" })}</p>
      <ul className="inside">
        <InsideItem item="year" />
        <InsideItem item="months">
          <div className="months" aria-hidden="true">{SAMPLE_MONTHS.map(([month, flow]) => <span key={month} className={`fl-${flow}`}>{month}</span>)}</div>
        </InsideItem>
        <InsideItem item="calendar">
          <p className="label mini-head">{t("toss-home.inside.calendar.month.label")}</p>
          {/* 2027년 10월 1일은 금요일이라 앞에 다섯 칸을 비웁니다. */}
          <div className="mini" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => <span key={`blank-${String(index)}`} />)}
            {october.map((level, index) => <span key={index} className={LEVEL_CLASS[level]}>{index + 1}</span>)}
          </div>
          <ul className="mini-legend note">
            {LEGEND.map(({ item, look }) => <li key={item}><i className={look} />{t(`toss-home.inside.calendar.legend.label.${item}`)}</li>)}
          </ul>
        </InsideItem>
        <InsideItem item="days" />
        <InsideItem item="same" />
      </ul>
    </section>
  );
}

function Notice() {
  const { deps } = useApp();
  const legalLink = (page: "terms" | "privacy") => (
    <a href={`${LEGAL_URL}${page}/?lang=ko`} onClick={(event) => { event.preventDefault(); void deps.toss.openUrl(event.currentTarget.href); }}>
      {t(`toss-home.legal.${page}.link`)}
    </a>
  );
  return (
    <section>
      <h2 className="subtitle">{t("toss-home.notice.head")}</h2>
      <ul className="bullets under">
        {NOTICES.map((item) => <li key={item}>{t(`toss-home.notice.item.${item}`)}</li>)}
        <li>{t("toss-home.contact.note")}<br /><SupportMail /></li>
      </ul>
      <div className="legal under">{legalLink("terms")}{legalLink("privacy")}</div>
    </section>
  );
}

function MyReports({ reports }: { readonly reports: readonly ReportSummary[] }) {
  const navigate = useNavigate();
  return (
    <section>
      <div className="between">
        <h2 className="title">{t("toss-home.reports.head")}</h2>
        <button type="button" className="text-btn" onClick={() => { void navigate("/list"); }}>{t("toss-home.reports.all.cta")}</button>
      </div>
      <div className="under">{reports.slice(0, RECENT).map((report) => <ReportRow key={report.number} report={report} onOpen={(path) => { void navigate(path); }} />)}</div>
    </section>
  );
}

export function Home() {
  const { deps, purchases, reloadPurchases, product, reloadProduct, setEntry } = useApp();
  const navigate = useNavigate();
  useEffect(() => { void reloadPurchases(); void reloadProduct(); }, [reloadPurchases, reloadProduct]);

  const start = () => { setEntry(EMPTY_ENTRY); void navigate("/birth"); };
  const resume = async () => {
    const draft = await readDraft(deps.toss);
    setEntry(draft === null ? EMPTY_ENTRY : fromPerson(draft.person));
    void navigate("/birth");
  };
  const bought = purchases.status === "ready" ? purchases.value : null;
  const hasTicket = bought?.hasTicket === true;

  return (
    <>
      <main>
        {hasTicket && (
          <Banner>
            <h2 className="subtitle">{t("toss-home.resume.title")}</h2>
            <p>{t("toss-home.resume.body")}</p>
          </Banner>
        )}
        <Opening />
        <Sample />
        <section><p className="read">{t("toss-home.hero.body")}</p></section>
        {bought !== null && bought.reports.length > 0 && <MyReports reports={bought.reports} />}
        {purchases.status === "failed" && (
          <Banner>
            <p>{t("toss-home.load.failed.note")}</p>
            <button type="button" className="btn soft" onClick={() => { void reloadPurchases(); }}>{t("toss-home.load.retry.cta")}</button>
          </Banner>
        )}
        <Inside />
        <section><p className="read">{t("toss-home.others.body")}</p></section>
        <Notice />
      </main>
      <div className="dock">
        {/* 이미 돈을 낸 사람에게는 가격과 새로 사기를 보이지 않습니다. */}
        {hasTicket ? <button type="button" className="btn fill" onClick={() => { void resume(); }}>{t("toss-home.resume.cta")}</button> : (
          <>
            {product.status === "ready" && <p className="price">{t("toss-home.price.note", { price: product.value.displayAmount })}</p>}
            <button type="button" className="btn fill" onClick={start}>{t("toss-home.start.cta")}</button>
          </>
        )}
      </div>
    </>
  );
}
