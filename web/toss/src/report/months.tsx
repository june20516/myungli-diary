import { useState } from "react";
import { t } from "../copy/ko.ts";
import { Part, Read } from "./text.tsx";
import type { Month } from "./types.ts";
import { periodText, pillarText, plain } from "./words.ts";

/** 오늘이 든 달. 이 해가 아니면 첫 달입니다. */
export function monthIndexOf(months: readonly Month[], today: string): number {
  return Math.max(0, months.findIndex(({ start, end }) => start <= today && today <= end));
}

/** 달 풀이와, 있으면 그 아래 작은 글로 달의 만남 */
export function MonthText({ month: { text, meeting } }: { readonly month: Month }) {
  return <><Read text={text} />{meeting !== undefined && <p className="meeting">{plain(meeting.text)}</p>}</>;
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
                <span className="subtitle">{periodText(month)}</span>
                <span className="note">{t("toss-report.month.item.title", { pillar: pillarText(month.pillar) })}</span>
              </span>
              <span className={`flow ${month.flow}`}>{t(`toss-report.month.flow.label.${month.flow}`)}</span>
            </summary>
            <MonthText month={month} />
          </details>
        ))}
      </div>
      <button type="button" className="text-btn" onClick={() => { setOpen(months.map(() => !allOpen)); }}>
        {t(allOpen ? "toss-report.month.toggle.cta.close" : "toss-report.month.toggle.cta.open")}
      </button>
    </Part>
  );
}
