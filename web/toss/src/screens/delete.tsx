import { useState } from "react";
import { Navigate, useNavigate, useOutletContext, useParams } from "react-router";
import { t } from "../copy/ko.ts";
import { Modal } from "../parts/basics.tsx";
import { useApp } from "../state/app-state.tsx";
import type { ListOutlet } from "./list.tsx";

export function DeleteDialog() {
  const { deps: { api }, purchases } = useApp();
  const { onDeleted } = useOutletContext<ListOutlet>();
  const { number } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"asking" | "deleting" | "failed">("asking");
  const report = purchases.status === "ready" ? purchases.value.reports.find((each) => each.number === number) : undefined;
  if (report === undefined) return <Navigate to="/list" replace />;

  const deleting = status === "deleting";
  const close = () => { if (!deleting) void navigate(-1); };
  const remove = async () => {
    setStatus("deleting");
    try {
      await api.deleteReport(report.number);
      onDeleted();
      void navigate(-1);
    } catch {
      setStatus("failed");
    }
  };
  const title = t("toss-delete.title.head", { name: report.name });
  return (
    <Modal role="alertdialog" label={title} onClose={close}>
      <h2 className="subtitle warn">{title}</h2>
      <p className="note">{t("toss-delete.title.body")}</p>
      {status === "failed" && <p className="error" role="status">{t("toss-delete.failed.note")}</p>}
      <div className="two">
        <button type="button" className="btn soft" autoFocus disabled={deleting} onClick={close}>{t("toss-delete.close.cta")}</button>
        <button type="button" className={deleting ? "btn ink breathe" : "btn ink"} disabled={deleting} onClick={() => { void remove(); }}>{t("toss-delete.confirm.cta")}</button>
      </div>
    </Modal>
  );
}
