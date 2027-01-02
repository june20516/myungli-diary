import type { ReactNode } from "react";
import { t } from "../copy/ko.ts";
import { ChapterSheep, Head, TOPIC_GROUND } from "./band.tsx";
import { MonthCells, Sign } from "./cells.tsx";
import { Paragraphs, Section } from "./text.tsx";
import { TOPIC_NAMES, type Month, type NewYearReport, type NotableMonth, type Topic, type TopicName } from "./types.ts";
import { periodText, plain } from "./words.ts";

type KnownTopic = Topic & { readonly topic: TopicName };

const REST_LABELS = { good: "restGood", busy: "restBusy", caution: "restCaution" } as const;

function monthLabel(topic: TopicName, kind: NotableMonth["kind"]): string {
  // 몸과 마음은 이름표가 다릅니다.
  return t(`toss-report.topic.month.label.${topic === "rest" ? REST_LABELS[kind] : kind}`);
}

function Notable({ topic, month }: { readonly topic: TopicName; readonly month: NotableMonth }) {
  return (
    <div className="when-row">
      <p className="small name"><Sign tone={`topic-${month.kind}`}>{monthLabel(topic, month.kind)}</Sign></p>
      <p className="big">{periodText(month)}</p>
      {month.text !== undefined && <p className="rest">{plain(month.text)}</p>}
    </div>
  );
}

/** 화면이 아는 주제만. */
export function knownTopics(topics: readonly Topic[]): readonly KnownTopic[] {
  return topics.flatMap((each) => {
    const topic = TOPIC_NAMES.find((name) => name === each.topic);
    return topic === undefined ? [] : [{ ...each, topic }];
  });
}

/** 눈여겨볼 달마다 한 덩이. 달 칸은 첫 달의 글과 함께 있고, 그런 달이 없으면 칸도 없습니다. */
export function topicMonths({ topic, notableMonths }: KnownTopic, months: readonly Month[]): readonly ReactNode[] {
  const toneOf = ({ start }: Month) => {
    const notable = notableMonths.find((month) => month.start <= start && start <= month.end);
    return notable && (`topic-${notable.kind}` as const);
  };
  return notableMonths.map((month, index) => (
    <div key={month.start} className="topic-months">
      {index === 0 && <MonthCells months={months} toneOf={toneOf} />}
      <Notable topic={topic} month={month} />
    </div>
  ));
}

/** 주제에서 꼽은 달이 한 해의 흐름과 다른지 */
function topicsDiffer({ topics, months }: NewYearReport): boolean {
  return topics.some(({ notableMonths }) => notableMonths.some(({ kind, start }) => months.find((month) => month.start === start)?.flow !== kind));
}

/** 주제의 달이 한 해의 달과 다른 까닭. 다르게 보이기 전에 맨 앞에서 말합니다(AQ13-R3). */
export function topicsNote(report: NewYearReport): ReactNode {
  return topicsDiffer(report) ? <p className="rest topics-note">{t("toss-report.topic.basis.note")}</p> : null;
}

export function TopicHead({ topic }: { readonly topic: TopicName }) {
  return <Head ground={TOPIC_GROUND[topic]} sheep={<ChapterSheep chapter={topic} />}><h3 className="big">{t(`toss-report.topic.item.title.${topic}`)}</h3></Head>;
}

export function TopicsPart({ report }: { readonly report: NewYearReport }) {
  const { topics, months } = report;
  const note = topicsNote(report);
  return (
    <div id="topics">
      <h2 className="spoken">{t("toss-report.topic.section.head")}</h2>
      {note !== null && <div className="text">{note}</div>}
      {knownTopics(topics).map((topic) => (
        <Section key={topic.topic}>
          <TopicHead topic={topic.topic} />
          <div className="text">
            <Paragraphs texts={topic.paragraphs} />
            {topicMonths(topic, months)}
          </div>
        </Section>
      ))}
    </div>
  );
}
