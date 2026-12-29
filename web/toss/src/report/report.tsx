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
import { decadeText, plain } from "./words.ts";

function Cover({ name, report: { calendar, headline }, action }: { readonly name: string; readonly report: NewYearReport; readonly action: ReactNode }) {
  return (
    <header className="cover">
      <h1 className="hero" id="report-title" tabIndex={-1}>{t("toss-report.cover.title", { name })}</h1>
      <Wheel levels={calendar.days.map(({ luckLevel }) => luckLevel)} />
      <p className="note pattern-note">{t("toss-report.cover.pattern.note")}</p>
      <p className="read lead">{plain(headline)}</p>
      <p className="note">{t("toss-report.cover.period.note")}</p>
      {action}
    </header>
  );
}

function DaeunPart({ daeun: { period, paragraphs } }: { readonly daeun: Daeun }) {
  return (
    <Part title={t("toss-report.decade.section.head")}>
      {period !== undefined && (
        <p className="label soft">{decadeText(period)}</p>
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

type Rarity = NonNullable<NewYearReport["rarity"]>;

/** 약 800명 중 1명 */
export function rarityCount({ oneIn, under }: Rarity, slot: "toss-report.same.count.title" | "toss-save.image.count" = "toss-report.same.count.title"): string {
  return t(`${slot}.${under ? "under" : "oneIn"}`, { n: oneIn.toLocaleString("ko") });
}

function RarityPart({ rarity }: { readonly rarity: Rarity }) {
  return (
    <Part title={t("toss-report.same.section.head")}>
      <p className="display">{rarityCount(rarity)}</p>
      <p className="note">{plain(rarity.text)}</p>
    </Part>
  );
}

export function ReportBody({ name, report, today, coverAction, after }: {
  readonly name: string;
  readonly report: NewYearReport;
  /** 한국의 오늘. 2027-02-04 */
  readonly today: string;
  /** 첫 장 맨 아래의 버튼 */
  readonly coverAction?: ReactNode;
  /** 맺음 뒤에 붙는 것(번호, 문의, 지우기) */
  readonly after: ReactNode;
}) {
  const hasSpecial = hasSpecialDays(report.specialDays);
  return (
    <main className="report">
      <Cover name={name} report={report} action={coverAction} />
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
