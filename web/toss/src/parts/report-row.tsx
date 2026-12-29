import type { ReactNode } from "react";
import type { ReportSummary } from "../api/port.ts";
import { dayText } from "../copy/format.ts";
import { t } from "../copy/ko.ts";
import { PLAIN_YEAR, Wheel } from "../report/wheel.tsx";

/** 리포트를 열 주소. 환불됐거나 모르는 상태면 null입니다. */
export function reportPath({ number, status }: ReportSummary): string | null {
  if (status === "ready") return `/report/${number}`;
  return status === "making" || status === "failed" ? `/making/${number}` : null;
}

function StatusLabel({ status }: { readonly status: ReportSummary["status"] }) {
  switch (status) {
    case "ready": return <span className="go">{t("toss-list.row.open.label")}</span>;
    case "making": return <span className="tag">{t("toss-list.row.making.label")}</span>;
    case "failed": return <span className="tag">{t("toss-list.row.failed.label")}</span>;
    case "refunded": return <span className="tag">{t("toss-list.row.refunded.label")}</span>;
    default: return null;
  }
}

export function ReportRow({ report, onOpen, children }: {
  readonly report: ReportSummary;
  readonly onOpen: (path: string) => void;
  readonly children?: ReactNode;
}) {
  const path = reportPath(report);
  const content = (
    <>
      {/* 목록의 등급(dayLevels, AQ8-R9)이 오기 전까지는 빈 무늬입니다. */}
      <span className="thumb"><Wheel levels={PLAIN_YEAR} /></span>
      <span className="words">
        <span>
          <span className="subtitle">{t("toss-list.row.title", { name: report.name })}</span><br />
          <span className="note">{t("toss-list.row.date.note", { date: dayText(report.createdAt) })}</span>
        </span>
        <StatusLabel status={report.status} />
      </span>
    </>
  );
  return (
    <div className="row">
      {path === null ? <div className="open">{content}</div> : <button type="button" className="open" onClick={() => { onOpen(path); }}>{content}</button>}
      {children}
    </div>
  );
}
