import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { EMPTY_ENTRY } from "../birth/entry.ts";
import { t } from "../copy/ko.ts";
import { Banner } from "../parts/basics.tsx";
import { ReportRow } from "../parts/report-row.tsx";
import type { DeleteOutlet } from "./delete.tsx";
import { useApp } from "../state/app-state.tsx";

const TOAST_MS = 2_500;

/** 리포트 화면에서 지우고 올 때 넘기는 값. */
export interface ListLocationState {
  readonly deleted?: boolean;
}

export function ListScreen() {
  const { deps, purchases, reloadPurchases, setEntry } = useApp();
  const navigate = useNavigate();
  const { deleted = false } = (useLocation().state as ListLocationState | null) ?? {};
  const [toast, setToast] = useState(deleted);
  useEffect(() => { void reloadPurchases(); }, [reloadPurchases]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => { setToast(false); }, TOAST_MS);
    return () => { clearTimeout(timer); };
  }, [toast]);

  const reports = purchases.status === "ready" ? purchases.value.reports : [];
  return (
    <>
      <main className="page" aria-busy={purchases.status === "loading"}>
        <h1 className="display">{t("toss-list.title.head")}</h1>
        {purchases.status === "failed" && (
          <Banner className="flat">
            <p>{t("toss-list.load-failed.body")}</p>
            <button type="button" className="btn soft" onClick={() => { void reloadPurchases(); }}>{t("toss-list.retry.cta")}</button>
          </Banner>
        )}
        {purchases.status === "ready" && reports.length === 0 && (
          <>
            <p className="read">{t("toss-list.empty.body")}</p>
            <p className="note">{t(`toss-list.empty.history.note.${deps.toss.platform()}`)}</p>
          </>
        )}
        {reports.length > 0 && (
          <>
            <p className="note">{t("toss-list.keep.note")}</p>
            <div>
              {reports.map((report) => (
                <ReportRow key={report.number} report={report} onOpen={(path) => { void navigate(path); }}>
                  {report.status === "refunded" && <p className="note">{t("toss-list.row.refunded.note")}</p>}
                  {report.status !== "making" && (
                    <button type="button" className="text-btn" onClick={() => { void navigate(`/list/delete/${report.number}`); }}>{t("toss-list.row.delete.cta")}</button>
                  )}
                </ReportRow>
              ))}
            </div>
          </>
        )}
      </main>
      <div className="dock"><button type="button" className="btn fill" onClick={() => { setEntry(EMPTY_ENTRY); void navigate("/birth"); }}>{t("toss-list.new.cta")}</button></div>
      {toast && <p className="toast" role="status">{t("toss-delete.deleted.toast")}</p>}
      <Outlet context={{
        reports,
        onDeleted: () => {
          setToast(true);
          void reloadPurchases();
          void navigate(-1);
        },
      } satisfies DeleteOutlet} />
    </>
  );
}
