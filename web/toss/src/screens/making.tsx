import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { t } from "../copy/ko.ts";
import { SupportMail } from "../parts/basics.tsx";
import { PLAIN_YEAR, Wheel } from "../report/wheel.tsx";
import { useApp } from "../state/app-state.tsx";
import { useReportProgress } from "../state/use-report-progress.ts";
import { useReveal } from "../state/use-reveal.ts";

/** 점마다 1ms씩 늦게 420ms 동안 색이 듭니다(design 명세). */
const COLORING_MS = 366 + 420;

export function MakingScreen() {
  const { deps: { api }, person } = useApp();
  const { number = "" } = useParams();
  const navigate = useNavigate();
  const { summary, levels, gone, offline, slow, retrying, retryFailed, retry } = useReportProgress(api, number);
  const dock = useReveal(retryFailed);
  const status = summary?.status ?? "making";
  const name = summary?.name ?? person?.name;

  useEffect(() => {
    if (gone) {
      void navigate("/list", { replace: true });
      return;
    }
    if (status === "making" || status === "failed") return;
    if (status !== "ready") {
      void navigate("/list", { replace: true });
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => { void navigate(`/report/${number}`, { replace: true }); }, still ? 0 : COLORING_MS);
    return () => { clearTimeout(timer); };
  }, [status, gone, number, navigate]);

  const failed = status === "failed";
  const body = failed ? "toss-making.failed.body" : slow ? "toss-making.slow.body" : "toss-making.making.body";
  return (
    <>
      <main className="cover full">
        <h1 className="display" aria-live="polite">{failed ? t("toss-making.failed.head") : name === undefined ? "" : t("toss-making.making.head", { name })}</h1>
        {!failed && <div className={status === "making" ? "breathe" : ""}><Wheel levels={levels ?? PLAIN_YEAR} /></div>}
        <p className="read">{t(body)}</p>
        {failed && (
          <div className="on-cover">
            <h2 className="label">{t("toss-making.number.label")}</h2>
            <p className="number">{number}</p>
            <p>{t("toss-making.contact.note")}<br /><SupportMail /></p>
          </div>
        )}
        {offline && <p className="on-cover" role="status">{t("toss-making.offline.note")}</p>}
      </main>
      <div ref={dock} className={`dock on-dark stack-s yield ${retryFailed ? "tall" : ""}`}>
        {retryFailed && <p className="on-cover" role="status">{t("toss-making.retry-failed.note")}</p>}
        {failed && <button type="button" className={retrying ? "btn paper breathe" : "btn paper"} disabled={retrying} aria-busy={retrying} onClick={() => { void retry(); }}>{t("toss-making.retry.cta")}</button>}
        <button type="button" className="btn line" onClick={() => { void navigate("/list", { replace: true }); }}>{t("toss-making.list.cta")}</button>
      </div>
    </>
  );
}
