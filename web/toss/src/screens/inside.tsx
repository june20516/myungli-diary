// 첫 화면의 "담긴 것": 가상 인물(server 견본 응답)의 리포트를 본문과 같은 부품으로 보입니다. 누를 것은 없습니다.
import sample from "@examples/new-year-report-me.json";
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Band, ChapterSheep, TOPIC_GROUND } from "../report/band.tsx";
import { GlanceRows } from "../report/glance.tsx";
import { monthMarks } from "../report/figures.ts";
import { LevelNames } from "../report/levels.tsx";
import { WhenLines, YearSheet } from "../report/lines.tsx";
import { FlowKey } from "../report/months.tsx";
import { TagDates, TagHead } from "../report/special.tsx";
import { Read } from "../report/text.tsx";
import { TwelveMonths, knownTopics } from "../report/topics.tsx";
import type { NewYearReport } from "../report/types.ts";
import { whensOf } from "../report/when.ts";
import { firstSentence } from "../report/words.ts";
import { tagPoses } from "../stickers/props.ts";

const REPORT = sample.newYear as NewYearReport;
const { year: BORN_YEAR, month: BORN_MONTH } = sample.birth.date;
const DAYS = REPORT.calendar.days;
const AUTUMN = DAYS.filter(({ date }) => date >= "2027-09-01" && date < "2027-12-01");
const [TAG] = REPORT.tags ?? [];
const TAG_WHEN = whensOf(REPORT, REPORT.tags ?? [], "").find(({ kind }) => kind === "tag");
const [POSE = "chew"] = tagPoses(REPORT.tags ?? []);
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
        {TAG !== undefined && TAG_WHEN !== undefined && <Taste item="days"><TagHead tag={TAG} index={0} pose={POSE} /><WhenLines when={TAG_WHEN} days={DAYS} /><TagDates tag={TAG} /><p className="rest">{firstSentence(TAG.text)}</p></Taste>}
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
