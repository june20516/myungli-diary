// 신년 리포트 본문. 토스에 기대지 않아 다른 곳에서도 그대로 그릴 수 있습니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { CalendarPart } from "./calendar.tsx";
import { MonthsPart } from "./months.tsx";
import { NatalPart } from "./natal.tsx";
import { SpecialPart, hasSpecialDays } from "./special.tsx";
import { Strip } from "./strip.tsx";
import { Paragraphs, Part, Read } from "./text.tsx";
import { TopicsPart } from "./topics.tsx";
import type { Daeun, NewYearReport, Theme } from "./types.ts";
import { Wheel } from "./wheel.tsx";
import { fullDayText, pillarText, plain } from "./words.ts";

function Cover({ name, report: { calendar, headline, start, end } }: { readonly name: string; readonly report: NewYearReport }) {
  return (
    <header className="cover">
      <h1 className="hero">{t("toss-report.cover.title", { name })}</h1>
      <Wheel levels={calendar.days.map(({ luckLevel }) => luckLevel)} />
      <p className="note pattern-note">{t("toss-report.cover.pattern.note")}</p>
      <p className="read lead">{plain(headline)}</p>
      <p className="note">{t("toss-report.cover.period.note", { start: fullDayText(start), end: fullDayText(end) })}</p>
    </header>
  );
}

function DaeunPart({ daeun: { period, paragraphs } }: { readonly daeun: Daeun }) {
  return (
    <Part title={t("toss-report.decade.section.head")}>
      {period !== undefined && (
        <p className="label soft">{t("toss-report.decade.range.note", { start: period.startYear, end: period.endYear, pillar: pillarText(period.pillar) })}</p>
      )}
      <Paragraphs texts={paragraphs} />
    </Part>
  );
}

function ThemePart({ theme }: { readonly theme: Theme }) {
  return (
    <section className="part">
      <h2 className="label soft">{t("toss-report.year.section.head")}</h2>
      <p className="hero">{plain(theme.title)}</p>
      <Paragraphs texts={[...theme.paragraphs, ...theme.meetings.map(({ text }) => text)]} />
    </section>
  );
}

function RarityPart({ rarity: { oneIn, under, text } }: { readonly rarity: NonNullable<NewYearReport["rarity"]> }) {
  return (
    <Part title={t("toss-report.same.section.head")}>
      <p className="display">{t(under ? "toss-report.same.count.under.title" : "toss-report.same.count.about.title", { n: oneIn.toLocaleString("ko") })}</p>
      <p className="note">{plain(text)}</p>
    </Part>
  );
}

export function ReportBody({ name, report, today, after }: {
  readonly name: string;
  readonly report: NewYearReport;
  /** 한국의 오늘. 2027-02-04 */
  readonly today: string;
  /** 맺음 뒤에 붙는 것(번호, 문의, 지우기) */
  readonly after: ReactNode;
}) {
  const hasSpecial = hasSpecialDays(report.specialDays);
  return (
    <main className="report">
      <Cover name={name} report={report} />
      <Strip hasSpecial={hasSpecial} />
      <NatalPart natal={report.natal} />
      <DaeunPart daeun={report.daeun} />
      <ThemePart theme={report.theme} />
      <TopicsPart topics={report.topics} />
      <MonthsPart months={report.months} today={today} />
      <CalendarPart calendar={report.calendar} />
      {hasSpecial && <SpecialPart days={report.specialDays} />}
      {report.rarity !== undefined && <RarityPart rarity={report.rarity} />}
      <section className="part closing"><Read text={report.wrap} /></section>
      {after}
    </main>
  );
}
