// 신년 리포트 본문. 토스에 기대지 않아 다른 곳에서도 그대로 그릴 수 있습니다.
import { useState, type ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { receivedProps } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import { AI_NOTICE } from "../switches.ts";
import { ChapterSheep, Head } from "./band.tsx";
import { CalendarPart } from "./calendar.tsx";
import { GlanceRows, GlanceTitle } from "./glance.tsx";
import { LevelNames } from "./levels.tsx";
import { YearLines } from "./lines.tsx";
import { MonthsPart } from "./months.tsx";
import { DaeunPart, NatalPart } from "./natal.tsx";
import { SpecialPart, SpecialTitle, TagDates, specialItems } from "./special.tsx";
import { Strip } from "./strip.tsx";
import { knownTags, writtenTimes } from "./tags.ts";
import { Read, Section } from "./text.tsx";
import { ThemePart } from "./theme.tsx";
import { TopicsPart } from "./topics.tsx";
import type { NewYearReport, ReportTag } from "./types.ts";
import { tagKey, whensOf } from "./when.ts";
import { plain } from "./words.ts";

/** 첫 장: 첫머리의 양과 받은 스티커, 이름, 올해의 제목 */
export function FrontPage({ name, report }: { readonly name: string; readonly report: NewYearReport }) {
  return (
    <header className="film front-page">
      <Stickers picture={{ kind: "share", props: receivedProps(report) }} moving={false} />
      <h1 className="name" id="report-title" tabIndex={-1}>{t("toss-report.cover.title", { name })}</h1>
      <p className="big">{plain(report.theme.title)}</p>
    </header>
  );
}

/** 한 줄과 한 해의 선 */
export function YearFigure({ report: { headline, calendar } }: { readonly report: NewYearReport }) {
  return (
    <>
      <div><Read text={headline} /></div>
      <YearLines days={calendar.days} />
      <LevelNames />
      <p className="small quiet">{t("toss-report.cover.pattern.note")}</p>
    </>
  );
}

type Rarity = NonNullable<NewYearReport["rarity"]>;

/** 약 800명 중 1명 */
export function rarityCount({ oneIn, under }: Rarity, slot: "toss-report.same.count.title" | "toss-save.image.count" = "toss-report.same.count.title"): string {
  return t(`${slot}.${under ? "under" : "oneIn"}`, { n: oneIn.toLocaleString("ko") });
}

export function RarityHead({ rarity }: { readonly rarity: Rarity }) {
  return (
    <Head cut="rarity" sheep={<Stickers picture={{ kind: "chapter", sheep: "wow" }} moving={false} />}>
      <h2 className="name">{t("toss-report.same.section.head")}</h2>
      <p className="big">{rarityCount(rarity)}</p>
    </Head>
  );
}

export function ClosingHead() {
  return <Head cut="end" sheep={<ChapterSheep chapter="end" />}><h2 className="big">{t("toss-report.closing.section.head")}</h2></Head>;
}

/** 재미와 참고로 본다는 것과 생성형 AI 고지 */
export function ClosingNotes() {
  return (
    <>
      <p className="small quiet">{t("toss-report.closing.fun.note")}</p>
      {AI_NOTICE && <p className="small quiet">{t("toss-report.closing.ai.note")}</p>}
    </>
  );
}

export function ReportBody({ name, report, today, coverAction, after }: {
  readonly name: string;
  readonly report: NewYearReport;
  /** 한국의 오늘. 2027-02-04 */
  readonly today: string;
  /** 한 해의 선 아래의 버튼 */
  readonly coverAction?: ReactNode;
  /** 맺음 뒤에 붙는 것(내려받기, 번호, 문의, 지우기) */
  readonly after: ReactNode;
}) {
  const { calendar: { days }, glance, natal, daeun, theme, topics, months, rarity } = report;
  const [picked, setPicked] = useState<string | null>(null);
  const tags = knownTags(report.tags);
  const whens = whensOf(report, tags, today);
  /** 달력으로 가서 그 이름표의 날만 켭니다. */
  const showAll = (tag: ReportTag) => {
    setPicked(tagKey(tag));
    requestAnimationFrame(() => { document.getElementById("found")?.scrollIntoView({ block: "center" }); });
  };
  const datesOf = (tag: ReportTag) => {
    const { picked: pickedBy } = writtenTimes(tag);
    if (pickedBy === null) return <TagDates tag={tag} />;
    // 고른 까닭이 같으면 처음 나오는 이름표에만 적습니다.
    const isFirst = tags.find((one) => writtenTimes(one).picked === pickedBy) === tag;
    const n = whens.find(({ key }) => key === tagKey(tag))?.stretches.reduce((sum, { length }) => sum + length, 0) ?? 0;
    return (
      <>
        <TagDates tag={tag} withReason={isFirst} />
        <button type="button" className="link" onClick={() => { showAll(tag); }}>{t("toss-report.special.tag.all.cta", { n })}</button>
      </>
    );
  };
  const special = specialItems(report, tags, whens, datesOf);
  return (
    <main className="report">
      <FrontPage name={name} report={report} />
      <Strip hasGlance={glance !== undefined} hasSpecial={special.length > 0} />
      {glance !== undefined && <Section id="glance"><div className="text"><GlanceTitle /><GlanceRows glance={glance} report={report} /></div></Section>}
      <Section>
        <div className="text">
          <YearFigure report={report} />
          <p className="small quiet">{t("toss-report.cover.period.note")}</p>
          {coverAction}
        </div>
      </Section>
      <NatalPart natal={natal} />
      <DaeunPart daeun={daeun} />
      <ThemePart theme={theme} pillars={natal.pillars} />
      <TopicsPart topics={topics} months={months} />
      <MonthsPart report={report} days={days} today={today} />
      <CalendarPart report={report} tags={tags} whens={whens} today={today} picked={picked} onPick={setPicked} />
      {special.length > 0 && <SpecialPart title={<SpecialTitle report={report} tags={tags} />} items={special} />}
      {rarity !== undefined && <Section><RarityHead rarity={rarity} /><div className="text"><p className="rest">{plain(rarity.text)}</p></div></Section>}
      <Section>
        <ClosingHead />
        <div className="text">
          <div><Read text={report.wrap} /></div>
          <ClosingNotes />
          {after}
        </div>
      </Section>
    </main>
  );
}
