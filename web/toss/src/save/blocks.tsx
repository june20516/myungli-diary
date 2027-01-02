// 내려받는 파일의 덩이(design README "내려받는 파일"). 덩이는 쪽 사이에서 나누지 않습니다.
// 제목과 그림은 첫 단락과 한 덩이라 쪽 끝에 홀로 남지 않고, 항목이 바뀌어도 남은 자리에서 이어 시작합니다. 주제 넷만 새 쪽에서 시작합니다.
import type { ReactNode } from "react";
import { CalendarHead, CautionNote, LevelCounts, NumberedDays, SameNameDay } from "../report/calendar.tsx";
import { CautionItem, GlanceRows, GlanceTitle, GoodItem, RememberItem } from "../report/glance.tsx";
import { AheadText, MonthHead, MonthMeeting, MonthsHead, PastMonth, PastTitle, splitMonths } from "../report/months.tsx";
import { DecadeFigure, DecadeHead, NatalFigure, NatalHead } from "../report/natal.tsx";
import { ClosingHead, ClosingNotes, RarityHead, YearFigure } from "../report/report.tsx";
import { AllTagDates, SpecialText, SpecialTitle, specialItems } from "../report/special.tsx";
import { knownTags } from "../report/tags.ts";
import { Read } from "../report/text.tsx";
import { LetterLabel, MeetingFigure, ThemeHead } from "../report/theme.tsx";
import { TopicHead, knownTopics, topicMonths } from "../report/topics.tsx";
import type { Daeun, Month, Natal, NewYearReport, RenderedText, ReportTag, Theme, Topic } from "../report/types.ts";
import { whensOf } from "../report/when.ts";
import { groupByMonth, monthTitle, plain } from "../report/words.ts";

type Blocks = readonly ReactNode[];

export interface FileBlock {
  readonly content: ReactNode;
  /** 앞쪽에 자리가 남아도 새 쪽에서 시작합니다. */
  readonly opensPage: boolean;
}
const following = (blocks: Blocks): readonly FileBlock[] => blocks.map((content) => ({ content, opensPage: false }));

/** 단락마다 한 덩이. head는 첫 단락에 붙습니다. */
function paragraphs(head: ReactNode, texts: readonly RenderedText[]): Blocks {
  if (texts.length === 0) return [head];
  return texts.map((text, index) => <>{index === 0 && head}<Read text={text} /></>);
}

function natalBlocks({ pillars, paragraphs: texts }: Natal): Blocks {
  return paragraphs(<><NatalHead /><NatalFigure pillars={pillars} /></>, texts);
}

function daeunBlocks({ period, paragraphs: texts }: Daeun): Blocks {
  return paragraphs(<><DecadeHead />{period !== undefined && <DecadeFigure period={period} />}</>, texts);
}

function themeBlocks(theme: Theme, pillars: Natal["pillars"]): Blocks {
  return [
    ...theme.paragraphs.map((text, index) => <>{index === 0 && <ThemeHead theme={theme} />}<LetterLabel index={index} /><Read text={text} /></>),
    ...theme.meetings.map((meeting) => <><MeetingFigure meeting={meeting} pillars={pillars} /><Read text={meeting.text} /></>),
  ];
}

/** 막대에는 주제의 이름이 없어, 다음 주제와 한 쪽에 있으면 그 주제의 막대로 읽힙니다. */
function topicBlocks(topics: readonly Topic[], months: readonly Month[]): readonly FileBlock[] {
  return knownTopics(topics).flatMap((topic) => {
    const blocks = [...paragraphs(<TopicHead topic={topic.topic} />, topic.paragraphs), ...topicMonths(topic, months)];
    return blocks.map((content, index) => ({ content, opensPage: index === 0 }));
  });
}

/** 비슷하게 좋은 달이 있으면 글이 길어 두 쪽으로 나눕니다. */
function glanceBlocks(report: NewYearReport): readonly FileBlock[] {
  const { glance } = report;
  if (glance === undefined) return [];
  if (glance.good.similar === undefined) return following([<><GlanceTitle /><GlanceRows glance={glance} report={report} /></>]);
  return [
    { content: <><GlanceTitle /><div className="glance"><GoodItem glance={glance} report={report} /></div></>, opensPage: false },
    { content: <><GlanceTitle /><div className="glance"><CautionItem glance={glance} report={report} /><RememberItem glance={glance} /></div></>, opensPage: true },
  ];
}

function monthBlocks(report: NewYearReport): Blocks {
  const { ahead, past } = splitMonths(report.months);
  const { monthsPast } = report;
  return [
    ...ahead.map((month, index) => (
      <>
        {index === 0 && <><MonthsHead /><AheadText report={report} /></>}
        <div className="when-row"><MonthHead month={month} /></div>
        <Read text={month.text} />
        <MonthMeeting month={month} />
      </>
    )),
    ...past.map((month, index) => <>{index === 0 && <PastTitle look="big" />}<PastMonth month={month} /></>),
    ...(monthsPast === undefined ? [] : [<Read text={monthsPast} />]),
  ];
}

/** 두 달씩 한 줄. 날 수를 만든 날부터 세므로 달력도 그날이 든 달부터입니다. */
function calendarBlocks({ calendar: { text, counts, countsFrom = "", days }, specialDays: { sameName } }: NewYearReport): Blocks {
  const remaining = groupByMonth(days).filter(({ days: month }) => month.some(({ date }) => date >= countsFrom));
  const months = remaining.map(({ key, days: month }) => <div key={key}><p className="name">{monthTitle(key)}</p><NumberedDays days={month} from={countsFrom} /></div>);
  const rows = months.flatMap((month, index) => (index % 2 === 0 ? [<div className="two-months">{month}{months[index + 1]}</div>] : []));
  return [
    <><CalendarHead /><Read text={text} /><LevelCounts counts={counts} /><CautionNote /></>,
    ...rows,
    ...(sameName === undefined ? [] : [<SameNameDay day={sameName} />]),
  ];
}

const datesOf = (tag: ReportTag) => <AllTagDates tag={tag} />;

/** 장의 제목은 첫 항목과 한 덩이입니다. */
function specialBlocks(report: NewYearReport): Blocks {
  const tags = knownTags(report.tags);
  // 파일에는 오늘이 없어 만든 날부터 셉니다.
  const whens = whensOf(report, tags, report.calendar.countsFrom ?? "");
  return specialItems(report, tags, whens, datesOf).map((item, index) => (
    <>{index === 0 && <SpecialTitle report={report} tags={tags} />}{item.head}{item.figure}<SpecialText item={item} /></>
  ));
}

export function blocksOf(report: NewYearReport): readonly FileBlock[] {
  const { natal, daeun, theme, topics, months, rarity, wrap } = report;
  const beforeTopics = [
    <YearFigure report={report} />,
    ...natalBlocks(natal),
    ...daeunBlocks(daeun),
    ...themeBlocks(theme, natal.pillars),
  ];
  const afterTopics = [
    ...monthBlocks(report),
    ...calendarBlocks(report),
    ...specialBlocks(report),
    // 끝의 둘을 나누어, 짧은 쪽이 생기면 리포트 중간이 아니라 마지막 쪽이 되게 합니다.
    ...(rarity === undefined ? [] : [<><RarityHead rarity={rarity} /><p className="rest">{plain(rarity.text)}</p></>]),
    <><ClosingHead /><Read text={wrap} /><ClosingNotes /></>,
  ];
  return [...glanceBlocks(report), ...following(beforeTopics), ...topicBlocks(topics, months), ...following(afterTopics)];
}
