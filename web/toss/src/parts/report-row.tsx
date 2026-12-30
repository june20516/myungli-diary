import { useId, type ReactNode } from "react";
import type { ReportSummary } from "../api/port.ts";
import { dayText } from "../copy/format.ts";
import { t } from "../copy/ko.ts";
import { plain } from "../report/words.ts";
import { SheepThumb } from "../stickers/stickers.tsx";

/** 리포트를 열 주소. 환불됐거나 모르는 상태면 null입니다. */
export function reportPath({ number, status }: ReportSummary): string | null {
  if (status === "ready") return `/report/${number}`;
  return status === "making" || status === "failed" ? `/making/${number}` : null;
}

/** 완성은 정면, 만드는 중은 웅크린 양, 나머지는 뒷모습. 상태는 글로도 적습니다. */
function poseFor(status: ReportSummary["status"]): SheepPose {
  if (status === "ready") return "front";
  return status === "making" ? "nap" : "back";
}

function StatusLabel({ status }: { readonly status: ReportSummary["status"] }) {
  switch (status) {
    case "making": return <span className="tag">{t("toss-list.row.making.label")}</span>;
    case "failed": return <span className="tag">{t("toss-list.row.failed.label")}</span>;
    case "refunded": return <span className="tag">{t("toss-list.row.refunded.label")}</span>;
    default: return null;
  }
}

export function ReportRow({ report, onOpen, onDelete, note }: {
  readonly report: ReportSummary;
  readonly onOpen: (path: string) => void;
  /** 지울 수 있는 줄에만 줍니다. */
  readonly onDelete?: (() => void) | undefined;
  readonly note?: ReactNode;
}) {
  const nameId = useId();
  const path = reportPath(report);
  const content = (
    <>
      <SheepThumb pose={poseFor(report.status)} />
      <span className="words">
        <span>
          <span className="subtitle" id={nameId}>{t("toss-list.row.title", { name: report.name })}</span>
          {report.status === "ready" && report.title !== undefined && <span className="theme">{plain(report.title)}</span>}
          <span className="note">{t("toss-list.row.date.note", { date: dayText(report.createdAt) })}</span>
        </span>
        <StatusLabel status={report.status} />
      </span>
    </>
  );
  const open = path === null ? undefined : () => { onOpen(path); };
  return (
    <div className="row">
      {open === undefined ? <div className="open">{content}</div> : <button type="button" className="open" onClick={open}>{content}</button>}
      {note}
      {(report.status === "ready" || onDelete !== undefined) && (
        <div className="row-foot">
          {report.status === "ready" && <button type="button" className="btn ink" aria-describedby={nameId} onClick={open}>{t("toss-list.row.open.label")}</button>}
          {onDelete !== undefined && <button type="button" className="faint-link" aria-describedby={nameId} onClick={onDelete}>{t("toss-list.row.delete.cta")}</button>}
        </div>
      )}
    </div>
  );
}
