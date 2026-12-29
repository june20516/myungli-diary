import { useState } from "react";
import { Navigate, useNavigate, useOutletContext, useParams } from "react-router";
import type { ReportSummary } from "../api/port.ts";
import { t } from "../copy/ko.ts";
import { Modal } from "../parts/basics.tsx";
import { useApp } from "../state/app-state.tsx";

/** 지우기 창을 여는 화면이 넘기는 값. */
export interface DeleteOutlet {
  readonly reports: readonly ReportSummary[];
  readonly onDeleted: () => void;
}

export function DeleteFromList() {
  return <DeleteDialog back="/list" />;
}

export function DeleteFromReport() {
  return <DeleteDialog back=".." />;
}

function DeleteDialog({ back }: { readonly back: string }) {
  const { deps: { api } } = useApp();
  const { reports, onDeleted } = useOutletContext<DeleteOutlet>();
  const { number } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"asking" | "deleting" | "failed">("asking");
  const report = reports.find((each) => each.number === number);
  if (report === undefined) return <Navigate to={back} replace />;

  const deleting = status === "deleting";
  const close = () => { if (!deleting) void navigate(-1); };
  const remove = async () => {
    setStatus("deleting");
    try {
      await api.deleteReport(report.number);
      onDeleted();
    } catch {
      setStatus("failed");
    }
  };
  const title = t("toss-delete.title.head", { name: report.name });
  return (
    <Modal role="alertdialog" label={title} onClose={close}>
      <h2 className="subtitle warn">{title}</h2>
      <p className="note">{t("toss-delete.title.body")}</p>
      <p className="note">{t("toss-delete.refund.note")}</p>
      {status === "failed" && <p className="error" role="status">{t("toss-delete.failed.note")}</p>}
      <div className="two">
        <button type="button" className="btn soft" autoFocus disabled={deleting} onClick={close}>{t("toss-delete.close.cta")}</button>
        <button type="button" className={deleting ? "btn ink breathe" : "btn ink"} disabled={deleting} onClick={() => { void remove(); }}>{t("toss-delete.confirm.cta")}</button>
      </div>
    </Modal>
  );
}
