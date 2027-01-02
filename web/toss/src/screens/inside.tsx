// 첫 화면의 "담긴 것": 가상 인물(server 견본 응답)의 리포트를 본문과 같은 부품으로 보입니다. 누를 것은 없습니다.
import sample from "@examples/new-year-report-me.json";
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Band, ChapterSheep, TOPIC_GROUND } from "../report/band.tsx";
import { NumberedDays } from "../report/calendar.tsx";
import { ToneKey } from "../report/cells.tsx";
import { GlanceRows, ToneCells } from "../report/glance.tsx";
import { groupsOf } from "../report/groups.ts";
import { KindEntry } from "../report/overview.tsx";
import { specialItems } from "../report/special.tsx";
import { madeOn } from "../report/when.ts";
import { Read } from "../report/text.tsx";
import { knownTopics } from "../report/topics.tsx";
import type { NewYearReport } from "../report/types.ts";

const REPORT = sample.newYear as NewYearReport;
const { year: BORN_YEAR, month: BORN_MONTH } = sample.birth.date;
/** 가장 좋은 날이 있는 달 */
const OCTOBER = REPORT.calendar.days.filter(({ date }) => date.startsWith("2027-10"));
const SPECIALS = groupsOf(specialItems(REPORT, REPORT.tags ?? [], madeOn(REPORT))).rare;
const WORK = REPORT.topics.find(({ topic }) => topic === "work")?.paragraphs[0];

function Taste({ item, children }: { readonly item: "days" | "glance" | "calendar" | "months" | "topics"; readonly children: ReactNode }) {
  return (
    <li>
      <h3 className="big">{t(`toss-home.inside.item.title.${item}`)}</h3>
      <p className="rest">{t(`toss-home.inside.item.body.${item}`)}</p>
      <div className="taste">{children}</div>
    </li>
  );
}

export function Inside() {
  return (
    <section>
      <div className="text">
        <h2 className="big">{t("toss-home.inside.head")}</h2>
        <p className="small quiet">{t("toss-home.inside.note", { year: BORN_YEAR, month: BORN_MONTH })}</p>
      </div>
      <ul className="tastes">
        <Taste item="days"><ul className="blocks">{SPECIALS.map((item) => <KindEntry key={item.when.key} item={item} />)}</ul></Taste>
        {REPORT.glance !== undefined && <Taste item="glance"><ToneCells report={REPORT} today="" /><GlanceRows glance={REPORT.glance} report={REPORT} today="" /></Taste>}
        <Taste item="calendar"><h4 className="name">{t("toss-home.inside.calendar.month.label")}</h4><NumberedDays days={OCTOBER} /><ToneKey of="days" /></Taste>
        <Taste item="months"><ToneCells report={REPORT} today="" /><ToneKey of="months" /></Taste>
        <Taste item="topics">
          <div className="four">
            {knownTopics(REPORT.topics).map(({ topic }) => <Band key={topic} ground={TOPIC_GROUND[topic]}><p className="name">{t(`toss-report.topic.item.title.${topic}`)}</p><ChapterSheep chapter={topic} /></Band>)}
          </div>
          {WORK !== undefined && <div className="passage"><p className="small quiet">{t("toss-home.inside.read.label")}</p><Read text={WORK} /></div>}
        </Taste>
      </ul>
    </section>
  );
}
