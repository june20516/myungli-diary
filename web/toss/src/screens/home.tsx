import { useEffect } from "react";
import { useNavigate } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { EMPTY_ENTRY, fromPerson } from "../birth/entry.ts";
import { t } from "../copy/ko.ts";
import { Banner, SupportMail } from "../parts/basics.tsx";
import { ReportRow } from "../parts/report-row.tsx";
import { readDraft } from "../purchase/draft.ts";
import { useApp } from "../state/app-state.tsx";
import { Stickers } from "../stickers/stickers.tsx";
import { AI_NOTICE } from "../switches.ts";
import { Inside } from "./inside.tsx";

const LEGAL_URL = "https://myungli-diary.app/legal/";
const NOTICES = ["keep", "download", "refund", "time", "reference", ...(AI_NOTICE ? ["ai" as const] : [])] as const;
const RECENT = 2;

function Opening() {
  const { storyMode } = useApp();
  return (
    <header className="film front-page">
      <Stickers picture={{ kind: "home" }} moving={storyMode === "moving"} />
      <h1 className="big">{t("toss-home.hero.title")}</h1>
      <p className="name">{t("toss-home.hero.body")}</p>
    </header>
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
    <section className="text">
      <h2 className="name">{t("toss-home.notice.head")}</h2>
      <ul className="bullets">
        {NOTICES.map((item) => <li key={item}>{t(`toss-home.notice.item.${item}`)}{item === "refund" && ` ${t(`toss-confirm.refund.where.body.${deps.toss.platform()}`)}`}</li>)}
        <li>{t("toss-home.contact.note")}<br /><SupportMail /></li>
      </ul>
      <div className="legal">{legalLink("terms")}{legalLink("privacy")}</div>
    </section>
  );
}

function MyReports({ reports }: { readonly reports: readonly ReportSummary[] }) {
  const navigate = useNavigate();
  return (
    <section className="text">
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
      <main className="report">
        {hasTicket && (
          <Banner>
            <h2 className="subtitle">{t("toss-home.resume.title")}</h2>
            <p>{t("toss-home.resume.body")}</p>
          </Banner>
        )}
        <Opening />
        {bought !== null && bought.reports.length > 0 && <MyReports reports={bought.reports} />}
        {purchases.status === "failed" && (
          <Banner>
            <p>{t("toss-home.load.failed.note")}</p>
            <button type="button" className="btn soft" onClick={() => { void reloadPurchases(); }}>{t("toss-home.load.retry.cta")}</button>
          </Banner>
        )}
        <Inside />
        <section className="text"><p className="rest">{t("toss-home.others.body")}</p></section>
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
