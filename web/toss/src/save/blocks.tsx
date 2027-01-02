// 내려받는 파일의 덩이(design README "내려받는 파일"). 덩이는 쪽 사이에서 나누지 않습니다.
// 제목과 그림은 첫 단락과 한 덩이라 쪽 끝에 홀로 남지 않고, 항목이 바뀌어도 남은 자리에서 이어 시작합니다. 주제 넷만 새 쪽에서 시작합니다.
import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { WhenBoard, boardRows, hasBoard, whenMonths } from "../report/board.tsx";
import { CalendarHead, CautionNote, LevelCounts, NumberedDays, SameNameDay } from "../report/calendar.tsx";
import { CautionItem, GlanceTitle, GoodItem, RememberItem, ToneCells } from "../report/glance.tsx";
import { AheadText, MonthHead, MonthMeeting, MonthsHead, PastMonth, PastTitle, splitMonths } from "../report/months.tsx";
import { groupsOf, ledgerMonths, type GroupName } from "../report/groups.ts";
import { GroupTitle, KindEntry, Ledger, MonthDays, OverviewHead, dayNotes, specialMonths } from "../report/overview.tsx";
import { DecadeFigure, DecadeHead, NatalFigure, NatalHead } from "../report/natal.tsx";
import { ClosingHead, ClosingNotes, RarityHead } from "../report/report.tsx";
import { CautionFirst, ReadingsTitle, SpecialHead, SpecialRead, SpecialTodo, specialItems } from "../report/special.tsx";
import { knownTags } from "../report/tags.ts";
import { Read } from "../report/text.tsx";
import { LetterLabel, MeetingFigure, ThemeHead } from "../report/theme.tsx";
import { TopicHead, knownTopics, topicMonths, topicsNote } from "../report/topics.tsx";
import type { Daeun, Natal, NewYearReport, RenderedText, Theme } from "../report/types.ts";
import { cautionsOf, madeOn } from "../report/when.ts";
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

function natalBlocks(natal: Natal): Blocks {
  return paragraphs(<><NatalHead /><NatalFigure natal={natal} /></>, natal.paragraphs);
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

/** 달 칸에는 주제의 이름이 없어, 다음 주제와 한 쪽에 있으면 그 주제의 칸으로 읽힙니다. */
function topicBlocks(report: NewYearReport): readonly FileBlock[] {
  const { topics, months } = report;
  return knownTopics(topics).flatMap((topic, place) => {
    const blocks = [...paragraphs(<>{place === 0 && topicsNote(report)}<TopicHead topic={topic.topic} /></>, topic.paragraphs), ...topicMonths(topic, months)];
    return blocks.map((content, index) => ({ content, opensPage: index === 0 }));
  });
}

/** 두 덩이라, 한 쪽에 들어가지 않으면 조심할 때부터 다음 쪽으로 갑니다. */
function glanceBlocks(report: NewYearReport): Blocks {
  const { glance, headline } = report;
  if (glance === undefined) return [<Read text={headline} />];
  return [
    <><GlanceTitle /><Read text={headline} /><ToneCells report={report} today={madeOn(report)} /><div className="glance"><GoodItem glance={glance} report={report} today={madeOn(report)} /></div></>,
    <div className="glance"><CautionItem glance={glance} report={report} today={madeOn(report)} /><RememberItem glance={glance} /></div>,
  ];
}

function monthBlocks(report: NewYearReport): Blocks {
  const { ahead, past } = splitMonths(report.months);
  const { monthsPast } = report;
  return [
    ...ahead.map((month, index) => (
      <>
        {index === 0 && <><MonthsHead /><AheadText report={report} /></>}
        <div className="when-row"><MonthHead month={month} glance={report.glance} /></div>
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

/** 파일의 한 쪽에 드는 표의 줄 수 */
const LEDGER_ROWS = 7;

/** 새 쪽에서 시작해, 화면과 같은 묶음 뒤에 날이 있는 달을 모두 펼칩니다. 표는 나누고 머리 줄을 다시 적습니다. */
function overviewBlocks(report: NewYearReport): readonly FileBlock[] {
  const items = itemsOf(report);
  if (items.length === 0) return [];
  const groups = groupsOf(items);
  const entries = (name: GroupName): Blocks => groups[name].map((item, index) => <>{index === 0 && <GroupTitle name={name} />}<ul className={name === "often" ? "blocks often" : "blocks"}><KindEntry item={item} /></ul></>);
  const rows = ledgerMonths(groups.often);
  const ledgers = Array.from({ length: Math.ceil(rows.length / LEDGER_ROWS) }, (_, page) => <Ledger items={groups.often} months={rows.slice(page * LEDGER_ROWS, (page + 1) * LEDGER_ROWS)} />);
  const notes = dayNotes(report, items, madeOn(report));
  const [first, ...others] = [...entries("rare"), ...entries("long"), ...entries("often"), ...ledgers, ...(notes === null ? [] : [notes])];
  const months = specialMonths(items, madeOn(report)).filter(({ pieces }) => pieces.length > 0).map((month, index) => (
    <>
      {index === 0 && <h3 className="big">{t("toss-report.special.all.view.label.month")}</h3>}
      <div className="month-list"><p className="name">{monthTitle(month.key)}</p><MonthDays month={month} items={items} cautions={cautionsOf(report)} /></div>
    </>
  ));
  return [<><OverviewHead report={report} />{first}</>, ...others, ...months].map((content, index) => ({ content, opensPage: index === 0 }));
}

const itemsOf = (report: NewYearReport) => specialItems(report, knownTags(report.tags), madeOn(report));

/** 머리와 할 일은 판의 첫 줄과 한 덩이이고, 날이 많으면 판이 줄 사이에서 쪽이 나뉩니다. 오늘을 모르는 파일에는 가까운 날이 없습니다. */
function specialBlocks(report: NewYearReport): Blocks {
  return itemsOf(report).flatMap((item, index) => {
    const { when } = item;
    const rows = hasBoard(when) ? boardRows(whenMonths(when, madeOn(report))) : [];
    const head = <>{index === 0 && <ReadingsTitle />}<SpecialHead item={item} /><SpecialTodo item={item} /><CautionFirst item={item} cautions={cautionsOf(report)} /></>;
    const boards = rows.map((months) => <WhenBoard when={when} months={months} />);
    const [first, ...others] = boards;
    return [<>{head}{first}</>, ...others, <SpecialRead item={item} />];
  });
}

export function blocksOf(report: NewYearReport): readonly FileBlock[] {
  const { natal, daeun, theme, rarity, wrap } = report;
  const beforeTopics = [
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
  return [...following(glanceBlocks(report)), ...overviewBlocks(report), ...following(beforeTopics), ...topicBlocks(report), ...following(afterTopics)];
}
