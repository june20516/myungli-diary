// 한 해를 한눈에: 가장 힘낼 때, 조심할 때, 하나만 기억할 것. 늘 석 줄입니다(AQ10-S1).
import { t } from "../copy/ko.ts";
import { ChapterSheep } from "./band.tsx";
import { FlowMark } from "./lines.tsx";
import type { Glance, GlanceMonth } from "./types.ts";
import { monthTitle, periodText, plain } from "./words.ts";

/** 10월. 해가 바뀐 뒤의 달이면 2028년 1월 */
export const glanceMonthName = (start: string) => monthTitle(start.slice(0, 7));

/** 그런 달이 없으면 달 이름 없이 글만 둡니다. 없다는 말은 그 글에 있습니다. */
function MonthRow({ kind, month: { start, end, text } }: { readonly kind: "good" | "caution"; readonly month: GlanceMonth }) {
  return (
    <div>
      <ChapterSheep chapter={kind} />
      <div>
        <p className="tone small"><FlowMark flow={kind} />{t(`toss-report.glance.item.label.${kind}`)}</p>
        {start !== undefined && end !== undefined && <p className="big">{glanceMonthName(start)}<small>{periodText({ start, end })}</small></p>}
        <p className="name">{plain(text)}</p>
      </div>
    </div>
  );
}

export function GlanceRows({ glance: { good, caution, remember } }: { readonly glance: Glance }) {
  return (
    <div className="glance">
      <MonthRow kind="good" month={good} />
      <MonthRow kind="caution" month={caution} />
      <div>
        <ChapterSheep chapter="remember" />
        <div>
          <p className="tone small">{t("toss-report.glance.item.label.remember")}</p>
          <p className="name">{plain(remember)}</p>
        </div>
      </div>
    </div>
  );
}

export function GlanceTitle() {
  return <h2 className="big">{t("toss-report.glance.section.head")}</h2>;
}
