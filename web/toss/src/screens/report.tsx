import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate, useParams } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { koreanToday } from "../birth/age.ts";
import { t } from "../copy/ko.ts";
import { SupportMail } from "../parts/basics.tsx";
import { ReportBody } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { PLAIN_YEAR, Wheel } from "../report/wheel.tsx";
import { useApp } from "../state/app-state.tsx";
import { useLeave } from "../state/use-leave.ts";
import type { DeleteOutlet } from "./delete.tsx";
import type { ListLocationState } from "./list.tsx";

const TOAST_MS = 2_500;

type Opened =
  | { readonly kind: "loading" | "failed" | "gone" | "refunded" | "not-ready" }
  | { readonly kind: "ready"; readonly summary: ReportSummary; readonly body: NewYearReport };

function openedFrom(found: { readonly summary: ReportSummary; readonly body: NewYearReport | null } | null): Opened {
  if (found === null) return { kind: "gone" };
  const { summary, body } = found;
  if (summary.status === "refunded") return { kind: "refunded" };
  if (summary.status === "making" || summary.status === "failed") return { kind: "not-ready" };
  return body === null ? { kind: "failed" } : { kind: "ready", summary, body };
}

function today(): string {
  const { year, month, day } = koreanToday(new Date());
  return [year, month, day].map((part) => String(part).padStart(2, "0")).join("-");
}

function Problem({ text, action, onAction }: { readonly text: string; readonly action: string; readonly onAction: () => void }) {
  return (
    <>
      <main className="page"><p className="read" role="status">{text}</p></main>
      <div className="dock"><button type="button" className="btn fill" onClick={onAction}>{action}</button></div>
    </>
  );
}

function Loading({ name }: { readonly name: string | undefined }) {
  return (
    <main className="report" aria-busy="true">
      <header className="cover">
        {name !== undefined && <h1 className="hero">{t("toss-report.cover.title", { name })}</h1>}
        <div className="breathe"><Wheel levels={PLAIN_YEAR} /></div>
      </header>
    </main>
  );
}

function AfterReport({ number }: { readonly number: string }) {
  const { deps } = useApp();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => { setCopied(false); }, TOAST_MS);
    return () => { clearTimeout(timer); };
  }, [copied]);
  // 복사하지 못해도 번호가 화면에 있어 옮겨 적을 수 있습니다.
  const copy = () => { deps.toss.copyText(number).then(() => { setCopied(true); }, () => undefined); };
  return (
    <section className="part after">
      <h2 className="label">{t("toss-report.number.label")}</h2>
      <p className="number">{number}</p>
      <p className="note">{t("toss-report.number.note")}</p>
      <button type="button" className="text-btn" onClick={copy}>{t("toss-report.number.copy.cta")}</button>
      <p className="note">{t("toss-report.number.contact.note")}</p>
      <SupportMail />
      <p className="note">{t("toss-report.keep.note")}</p>
      <button type="button" className="text-btn faint" onClick={() => { void navigate("delete"); }}>{t("toss-report.delete.cta")}</button>
      {copied && <p className="toast" role="status">{t("toss-report.number.copied.toast")}</p>}
    </section>
  );
}

export function ReportScreen() {
  const { deps: { api }, purchases, person } = useApp();
  const { number = "" } = useParams();
  const navigate = useNavigate();
  const leave = useLeave();
  const [opened, setOpened] = useState<Opened>({ kind: "loading" });

  const load = useCallback(() => {
    let current = true;
    setOpened({ kind: "loading" });
    api.report(number).then(
      (found) => { if (current) setOpened(openedFrom(found)); },
      () => { if (current) setOpened({ kind: "failed" }); },
    );
    return () => { current = false; };
  }, [api, number]);
  useEffect(() => load(), [load]);

  const goToList = () => { void navigate("/list", { replace: true }); };
  switch (opened.kind) {
    case "loading": {
      const known = purchases.status === "ready" ? purchases.value.reports.find((each) => each.number === number) : undefined;
      return <Loading name={known?.name ?? person?.name} />;
    }
    case "failed": return <Problem text={t("toss-report.load-failed.body")} action={t("toss-report.retry.cta")} onAction={load} />;
    case "refunded": return <Problem text={t("toss-report.refunded.body")} action={t("toss-report.list.cta")} onAction={goToList} />;
    case "gone": return <Problem text={t("toss-report.gone.body")} action={t("toss-report.list.cta")} onAction={goToList} />;
    case "not-ready": return <Navigate to={`/making/${number}`} replace />;
    case "ready": break;
  }
  const outlet: DeleteOutlet = {
    reports: [opened.summary],
    onDeleted: () => { leave("/list", { deleted: true } satisfies ListLocationState); },
  };
  return (
    <>
      <ReportBody name={opened.summary.name} report={opened.body} today={today()} after={<AfterReport number={number} />} />
      <Outlet context={outlet} />
    </>
  );
}
