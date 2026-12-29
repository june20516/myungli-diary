import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { t } from "../copy/ko.ts";
import { ReportRow, reportPath } from "../parts/report-row.tsx";
import { useApp } from "../state/app-state.tsx";

export function SameScreen() {
  const { deps: { api }, person } = useApp();
  const { number } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState<ReportSummary | null | undefined>(undefined);
  useEffect(() => {
    api.reports().then((reports) => { setReport(reports.find((each) => each.number === number) ?? null); }, () => { setReport(null); });
  }, [api, number]);

  if (report === undefined) return <main className="page" aria-busy="true" />;
  // 입력 화면에서 본 리포트가 그사이 사라졌으면 물을 것이 없습니다.
  if (report === null) return <Navigate to="/confirm" replace />;
  const path = reportPath(report);
  const otherCalendar = person !== null && person.birth.calendar !== report.birth.calendar;
  return (
    <>
      <main className="page">
        <h1 className="display">{t("toss-same.title.head", { name: report.name })}</h1>
        <p className="read">{t("toss-same.title.body")}</p>
        {otherCalendar && <p>{t("toss-same.calendar.note")}</p>}
        <ReportRow report={report} onOpen={(to) => { void navigate(to); }} />
      </main>
      <div className="dock stack-s yield">
        {path !== null && <button type="button" className="btn fill" onClick={() => { void navigate(path); }}>{t("toss-same.view.cta")}</button>}
        <button type="button" className="btn soft" onClick={() => { void navigate("/confirm"); }}>{t("toss-same.again.cta")}</button>
      </div>
    </>
  );
}
