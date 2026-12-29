// 내려받는 파일의 덩이(design README "내려받는 파일"). 덩이는 쪽 사이에서 나누지 않습니다.
// 제목과 그림은 첫 단락과 한 덩이라 쪽 끝에 홀로 남지 않고, 항목이 바뀌어도 남은 자리에서 이어 시작합니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { Band, MONTHS_GROUND } from "../report/band.tsx";
import { LevelCounts, NumberedDays, SameNameDay } from "../report/calendar.tsx";
import { MonthHead, MonthMeeting } from "../report/months.tsx";
import { DecadeFigure, NatalFigure } from "../report/natal.tsx";
import { FunNote, RarityBand } from "../report/report.tsx";
import { knownTags, specialItems } from "../report/special.tsx";
import { Read } from "../report/text.tsx";
import { LetterLabel, MeetingFigure, ThemeBand } from "../report/theme.tsx";
import { Notable, TopicBand, knownTopics } from "../report/topics.tsx";
import type { Daeun, Month, Natal, NewYearReport, RenderedText, Theme, Topic } from "../report/types.ts";
import { groupByMonth, monthTitle } from "../report/words.ts";

type Blocks = readonly ReactNode[];

const title = (text: string) => <h2 className="big">{text}</h2>;

/** 단락마다 한 덩이. head는 첫 단락에 붙습니다. */
function paragraphs(head: ReactNode, texts: readonly RenderedText[]): Blocks {
  if (texts.length === 0) return [head];
  return texts.map((text, index) => <>{index === 0 && head}<Read text={text} /></>);
}

function natalBlocks({ pillars, paragraphs: texts }: Natal): Blocks {
  return paragraphs(<>{title(t("toss-report.nature.section.head"))}<NatalFigure pillars={pillars} /></>, texts);
}

function daeunBlocks({ period, paragraphs: texts }: Daeun): Blocks {
  return paragraphs(<>{title(t("toss-report.decade.section.head"))}{period !== undefined && <DecadeFigure period={period} />}</>, texts);
}

function themeBlocks(theme: Theme, pillars: Natal["pillars"]): Blocks {
  return [
    ...theme.paragraphs.map((text, index) => <>{index === 0 && <ThemeBand theme={theme} />}<LetterLabel index={index} /><Read text={text} /></>),
    ...theme.meetings.map((meeting) => <><MeetingFigure meeting={meeting} pillars={pillars} /><Read text={meeting.text} /></>),
  ];
}

function topicBlocks(topics: readonly Topic[], months: readonly Month[]): Blocks {
  return knownTopics(topics).flatMap((topic) => [
    ...paragraphs(<TopicBand topic={topic} months={months} />, topic.paragraphs),
    ...topic.notableMonths.map((month) => <Notable topic={topic.topic} month={month} />),
  ]);
}

function monthBlocks(months: readonly Month[]): Blocks {
  return months.flatMap((month, index) => [
    <>
      {index === 0 && <Band ground={MONTHS_GROUND}>{title(t("toss-report.month.section.head"))}</Band>}
      <div className="when-row"><MonthHead month={month} /></div>
      <Read text={month.text} />
    </>,
    ...(month.meeting === undefined ? [] : [<MonthMeeting meeting={month.meeting} />]),
  ]);
}

/** 두 달씩 한 줄 */
function calendarBlocks({ calendar: { text, counts, days }, specialDays: { sameName } }: NewYearReport): Blocks {
  const months = groupByMonth(days).map(({ key, days: month }) => <div key={key}><p className="name">{monthTitle(key)}</p><NumberedDays days={month} /></div>);
  const rows = months.flatMap((month, index) => (index % 2 === 0 ? [<div className="two-months">{month}{months[index + 1]}</div>] : []));
  const [firstRow, ...otherRows] = rows;
  return [
    <>{title(t("toss-report.calendar.section.head"))}<Read text={text} /><LevelCounts counts={counts} />{firstRow}</>,
    ...otherRows,
    ...(sameName === undefined ? [] : [<SameNameDay day={sameName} />]),
  ];
}

export function blocksOf(report: NewYearReport): Blocks {
  const { natal, daeun, theme, topics, months, calendar, specialDays, rarity, wrap } = report;
  return [
    ...natalBlocks(natal),
    ...daeunBlocks(daeun),
    ...themeBlocks(theme, natal.pillars),
    ...topicBlocks(topics, months),
    ...monthBlocks(months),
    ...calendarBlocks(report),
    ...specialItems(specialDays, knownTags(report.tags), calendar.days).map(({ band, head, text }) => <>{band}{head}<Read text={text} /></>),
    // 끝의 둘을 나누어, 짧은 쪽이 생기면 리포트 중간이 아니라 마지막 쪽이 되게 합니다.
    ...(rarity === undefined ? [] : [<RarityBand rarity={rarity} />]),
    <><Read text={wrap} /><FunNote /></>,
  ];
}
