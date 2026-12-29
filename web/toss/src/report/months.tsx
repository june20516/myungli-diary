import { useState } from "react";
import { t } from "../copy/ko.ts";
import { Part, Read } from "./text.tsx";
import type { Month } from "./types.ts";
import { monthOf, periodText, pillarText } from "./words.ts";

/** 오늘이 든 달. 이 해가 아니면 첫 달입니다. */
export function monthIndexOf(months: readonly Month[], today: string): number {
  return Math.max(0, months.findIndex(({ start, end }) => start <= today && today <= end));
}

export function MonthsPart({ months, today }: { readonly months: readonly Month[]; readonly today: string }) {
  const [open, setOpen] = useState<readonly boolean[]>(() => months.map((_, index) => index === monthIndexOf(months, today)));
  const allOpen = open.every(Boolean);
  return (
    <Part id="months" title={t("toss-report.month.section.head")}>
      <div className="month-list">
        {months.map((month, index) => (
          <details key={month.start} open={open[index] ?? false} onToggle={(event) => {
            const now = event.currentTarget.open;
            setOpen((before) => (before[index] === now ? before : before.with(index, now)));
          }}>
            <summary>
              <span>
                <span className="subtitle">{t("toss-report.month.item.title", { month: monthOf(month.start), pillar: pillarText(month.pillar) })}</span>
                <span className="note">{periodText(month)}</span>
              </span>
              <span className={`flow ${month.flow}`}>{t(`toss-report.month.flow.${month.flow}.label`)}</span>
            </summary>
            <Read text={month.text} />
          </details>
        ))}
      </div>
      <button type="button" className="text-btn" onClick={() => { setOpen(months.map(() => !allOpen)); }}>
        {t(allOpen ? "toss-report.month.toggle.close.cta" : "toss-report.month.toggle.open.cta")}
      </button>
    </Part>
  );
}
