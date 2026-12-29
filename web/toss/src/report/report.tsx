// 신년 리포트 본문. 토스에 기대지 않아 다른 곳에서도 그대로 그릴 수 있습니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Band, RARITY_GROUND } from "./band.tsx";
import { CalendarPart } from "./calendar.tsx";
import { YearLines } from "./lines.tsx";
import { MonthsPart } from "./months.tsx";
import { DaeunPart, NatalPart } from "./natal.tsx";
import { SpecialPart, knownTags, specialItems } from "./special.tsx";
import { Strip } from "./strip.tsx";
import { Read, Section } from "./text.tsx";
import { ThemePart } from "./theme.tsx";
import { TopicsPart } from "./topics.tsx";
import type { NewYearReport } from "./types.ts";
import { plain } from "./words.ts";

function Cover({ name, report: { calendar, headline }, action }: { readonly name: string; readonly report: NewYearReport; readonly action: ReactNode }) {
  return (
    <header className="band seen">
      <h1 className="big" id="report-title" tabIndex={-1}>{t("toss-report.cover.title", { name })}</h1>
      <YearLines levels={calendar.days.map(({ luckLevel }) => luckLevel)} />
      <p className="small">{t("toss-report.cover.pattern.note")}</p>
      <div><Read text={headline} /></div>
      <p className="small">{t("toss-report.cover.period.note")}</p>
      {action}
    </header>
  );
}

type Rarity = NonNullable<NewYearReport["rarity"]>;

/** 약 800명 중 1명 */
export function rarityCount({ oneIn, under }: Rarity, slot: "toss-report.same.count.title" | "toss-save.image.count" = "toss-report.same.count.title"): string {
  return t(`${slot}.${under ? "under" : "oneIn"}`, { n: oneIn.toLocaleString("ko") });
}

export function RarityBand({ rarity }: { readonly rarity: Rarity }) {
  return (
    <Band ground={RARITY_GROUND}>
      <h2 className="name">{t("toss-report.same.section.head")}</h2>
      <p className="big">{rarityCount(rarity)}</p>
      <p className="small">{plain(rarity.text)}</p>
    </Band>
  );
}

export function FunNote() {
  return <p className="small quiet">{t("toss-report.closing.fun.note")}</p>;
}

export function ReportBody({ name, report, today, coverAction, after }: {
  readonly name: string;
  readonly report: NewYearReport;
  /** 한국의 오늘. 2027-02-04 */
  readonly today: string;
  /** 첫 장 맨 아래의 버튼 */
  readonly coverAction?: ReactNode;
  /** 맺음 뒤에 붙는 것(내려받기, 번호, 문의, 지우기) */
  readonly after: ReactNode;
}) {
  const { calendar: { days }, natal, daeun, theme, topics, months, rarity } = report;
  const tags = knownTags(report.tags);
  const special = specialItems(report.specialDays, tags, days);
  return (
    <main className="report">
      <Cover name={name} report={report} action={coverAction} />
      <Strip hasSpecial={special.length > 0} />
      <NatalPart natal={natal} />
      <DaeunPart daeun={daeun} />
      <ThemePart theme={theme} pillars={natal.pillars} />
      <TopicsPart topics={topics} months={months} />
      <MonthsPart months={months} days={days} today={today} />
      <CalendarPart report={report} tags={tags} />
      {special.length > 0 && <SpecialPart items={special} />}
      <Section>
        {rarity !== undefined && <RarityBand rarity={rarity} />}
        <div className="text">
          <div><Read text={report.wrap} /></div>
          <FunNote />
          {after}
        </div>
      </Section>
    </main>
  );
}
