// 첫 화면의 "담긴 것": 가상 인물(server 견본 응답)의 리포트를 본문과 같은 부품으로 보입니다. 누를 것은 없습니다.
import sample from "@examples/new-year-report-me.json";
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Band, ChapterSheep, TOPIC_GROUND } from "../report/band.tsx";
import { GlanceRows } from "../report/glance.tsx";
import { monthMarks } from "../report/figures.ts";
import { WhenBoard, whenMonths } from "../report/board.tsx";
import { LevelNames } from "../report/levels.tsx";
import { YearSheet } from "../report/lines.tsx";
import { FlowKey } from "../report/months.tsx";
import { SpecialHead, SpecialTodo, specialItems } from "../report/special.tsx";
import { madeOn } from "../report/when.ts";
import { Read } from "../report/text.tsx";
import { TwelveMonths, knownTopics } from "../report/topics.tsx";
import type { NewYearReport } from "../report/types.ts";

const REPORT = sample.newYear as NewYearReport;
const { year: BORN_YEAR, month: BORN_MONTH } = sample.birth.date;
const AUTUMN = REPORT.calendar.days.filter(({ date }) => date >= "2027-09-01" && date < "2027-12-01");
const SPECIAL = specialItems(REPORT, REPORT.tags ?? [], madeOn(REPORT)).find(({ when }) => when.kind === "tag");
const WORK = REPORT.topics.find(({ topic }) => topic === "work")?.paragraphs[0];
const FLOWS = monthMarks(REPORT.months, (start) => REPORT.months.find((month) => month.start === start)?.flow);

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
        {SPECIAL !== undefined && <Taste item="days"><SpecialHead item={SPECIAL} /><SpecialTodo item={SPECIAL} /><WhenBoard when={SPECIAL.when} months={whenMonths(SPECIAL.when, madeOn(REPORT))} look={SPECIAL.dates} /></Taste>}
        {REPORT.glance !== undefined && <Taste item="glance"><GlanceRows glance={REPORT.glance} report={REPORT} /></Taste>}
        <Taste item="calendar"><YearSheet days={AUTUMN} today="" lit={null} /><LevelNames /></Taste>
        <Taste item="months"><TwelveMonths marks={FLOWS} /><FlowKey /></Taste>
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
