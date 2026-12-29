// 내려받는 파일에 싣는 것(design README "내려받는 파일"). 묶음은 새 쪽에서 시작하고, 덩이는 쪽 사이에서 나누지 않습니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Legend, MonthGrid, groupByMonth } from "../report/calendar.tsx";
import { MonthText } from "../report/months.tsx";
import { Pillars } from "../report/natal.tsx";
import { rarityCount } from "../report/report.tsx";
import { specialDayItems } from "../report/special.tsx";
import { Read } from "../report/text.tsx";
import { Notable, knownTopics } from "../report/topics.tsx";
import type { Daeun, Month, NewYearReport, RenderedText, Theme } from "../report/types.ts";
import { decadeText, periodText, pillarText, plain } from "../report/words.ts";

type Blocks = readonly ReactNode[];

const reads = (texts: readonly RenderedText[]): Blocks => texts.map((text) => <Read text={text} />);

/** 제목만 쪽 끝에 남지 않게 첫 덩이에 붙입니다. */
function withHead(head: ReactNode, [first, ...rest]: Blocks): Blocks {
  return [<>{head}{first}</>, ...rest];
}

const title = (text: string) => <h2 className="title">{text}</h2>;

function daeunBlocks({ period, paragraphs }: Daeun): Blocks {
  const range = period === undefined ? null : <p className="label soft">{decadeText(period)}</p>;
  return withHead(<>{title(t("toss-report.decade.section.head"))}{range}</>, reads(paragraphs));
}

function themeBlocks(theme: Theme): Blocks {
  const head = <><h2 className="label soft">{t("toss-report.year.section.head")}</h2><p className="hero">{plain(theme.title)}</p></>;
  return withHead(head, reads([...theme.paragraphs, ...theme.meetings.map(({ text }) => text)]));
}

function monthBlock(month: Month): ReactNode {
  return (
    <article className="topic">
      <p className="subtitle">{periodText(month)}</p>
      <p className="note">{t("toss-report.month.item.title", { pillar: pillarText(month.pillar) })}, {t(`toss-report.month.flow.label.${month.flow}`)}</p>
      <MonthText month={month} />
    </article>
  );
}

function calendarBlocks({ text, counts, days }: NewYearReport["calendar"]): Blocks {
  const months = groupByMonth(days);
  const pairs = months.flatMap((month, index) => (index % 2 === 0 ? [[month, months[index + 1] ?? []]] : []));
  return [<><Read text={text} /><Legend counts={counts} /></>, ...pairs.map((pair) => <div className="year">{pair.map((month, index) => <MonthGrid key={index} days={month} />)}</div>)];
}

function lastBlocks({ rarity, wrap }: NewYearReport): Blocks {
  const closing = <Read text={wrap} />;
  if (rarity === undefined) return [closing];
  return [<>{title(t("toss-report.same.section.head"))}<p className="display">{rarityCount(rarity)}</p><p className="note">{plain(rarity.text)}</p></>, closing];
}

export function chaptersOf(report: NewYearReport): readonly Blocks[] {
  const special = specialDayItems(report.specialDays);
  return [
    withHead(title(t("toss-report.nature.section.head")), [<Pillars pillars={report.natal.pillars} />, ...reads(report.natal.paragraphs)]),
    daeunBlocks(report.daeun),
    themeBlocks(report.theme),
    ...knownTopics(report.topics).map(({ topic, paragraphs, notableMonths }) => withHead(
      <h2 className="subtitle">{t(`toss-report.topic.item.title.${topic}`)}</h2>,
      [...reads(paragraphs), ...notableMonths.map((month) => <Notable topic={topic} month={month} />)],
    )),
    withHead(title(t("toss-report.month.section.head")), report.months.map(monthBlock)),
    withHead(title(t("toss-report.calendar.section.head")), calendarBlocks(report.calendar)),
    ...(special.length === 0 ? [] : [withHead(title(t("toss-report.special.section.head")), special)]),
    lastBlocks(report),
  ];
}
