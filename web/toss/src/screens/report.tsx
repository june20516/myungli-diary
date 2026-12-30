import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate, useParams } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { koreanToday } from "../birth/age.ts";
import { t } from "../copy/ko.ts";
import { SupportMail } from "../parts/basics.tsx";
import { ReportBody } from "../report/report.tsx";
import type { NewYearReport } from "../report/types.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { useApp } from "../state/app-state.tsx";
import { useLeave } from "../state/use-leave.ts";
import { scenesOf } from "../story/scenes.ts";
import { Story } from "../story/story.tsx";
import { useStory } from "../story/use-story.ts";
import type { DeleteOutlet } from "./delete.tsx";
import type { ListLocationState } from "./list.tsx";
import type { SaveOutlet } from "./save.tsx";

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
  const { storyMode } = useApp();
  return (
    <main className="report" aria-busy="true">
      <header className="film front-page">
        <div className={storyMode === "moving" ? "breathe" : undefined}><Stickers picture={{ kind: "share", props: [] }} moving={false} /></div>
        {name !== undefined && <h1 className="name">{t("toss-report.cover.title", { name })}</h1>}
      </header>
    </main>
  );
}

function SaveButton({ className }: { readonly className?: string }) {
  const navigate = useNavigate();
  return <button type="button" className={className} onClick={() => { void navigate("save"); }}>{t("toss-report.save.open.cta")}</button>;
}

/** 한 해의 선 아래의 버튼들 */
function CoverActions() {
  const { storyMode } = useApp();
  const navigate = useNavigate();
  return (
    <div className="turn">
      {storyMode !== "off" && <button type="button" onClick={() => { void navigate("story"); }}>{t("toss-report.cover.story.cta")}</button>}
      <SaveButton />
    </div>
  );
}

function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (toast === null) return;
    const timer = setTimeout(() => { setToast(null); }, TOAST_MS);
    return () => { clearTimeout(timer); };
  }, [toast]);
  return [toast, setToast] as const;
}

function AfterReport({ number, onCopied }: { readonly number: string; readonly onCopied: () => void }) {
  const { deps } = useApp();
  const navigate = useNavigate();
  // 복사하지 못해도 번호가 화면에 있어 옮겨 적을 수 있습니다.
  const copy = () => { deps.toss.copyText(number).then(onCopied, () => undefined); };
  return (
    <>
      <SaveButton className="btn fill" />
      <div className="after">
        <h2 className="small quiet">{t("toss-report.number.label")}</h2>
        <p className="number">{number}</p>
        <p className="small quiet">{t("toss-report.number.note")}</p>
        <button type="button" className="text-btn" onClick={copy}>{t("toss-report.number.copy.cta")}</button>
        <p className="small quiet">{t("toss-report.number.contact.note")}</p>
        <SupportMail />
        <p className="small quiet">{t("toss-report.keep.note")}</p>
        <button type="button" className="text-btn faint" onClick={() => { void navigate("delete"); }}>{t("toss-report.delete.cta")}</button>
      </div>
    </>
  );
}

export function ReportScreen() {
  const { deps: { api, toss }, storyMode, purchases, person } = useApp();
  const { number = "" } = useParams();
  const navigate = useNavigate();
  const leave = useLeave();
  const story = useStory(toss, number, storyMode);
  const [toast, setToast] = useToast();
  const [opened, setOpened] = useState<Opened>({ kind: "loading" });

  // 첫머리에서 넘어오면 본문의 맨 위에서, 화면 낭독기는 제목부터 시작합니다.
  const [fromStory, setFromStory] = useState(false);
  useEffect(() => {
    if (!fromStory || story.showing) return;
    window.scrollTo(0, 0);
    document.getElementById("report-title")?.focus({ preventScroll: true });
    setFromStory(false);
  }, [fromStory, story.showing]);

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

  const finishStory = () => {
    story.finish();
    setFromStory(true);
  };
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
  if (story.checking) return <Loading name={opened.summary.name} />;
  if (story.showing) return <Story scenes={scenesOf(opened.summary.name, opened.body)} mode={storyMode} at={story.at} goTo={story.goTo} onDone={finishStory} />;
  const outlet: DeleteOutlet & SaveOutlet = {
    name: opened.summary.name,
    report: opened.body,
    onSaved: () => { setToast(t("toss-save.saved.toast")); void navigate(-1); },
    reports: [opened.summary],
    onDeleted: () => { leave("/list", { deleted: true } satisfies ListLocationState); },
  };
  return (
    <>
      <ReportBody name={opened.summary.name} report={opened.body} today={today()} coverAction={<CoverActions />}
        after={<AfterReport number={number} onCopied={() => { setToast(t("toss-report.number.copied.toast")); }} />} />
      {toast !== null && <p className="toast" role="status">{toast}</p>}
      <Outlet context={outlet} />
    </>
  );
}
