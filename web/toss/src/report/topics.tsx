import type { CSSProperties } from "react";
import { t } from "../copy/ko.ts";
import { Band, TOPIC_GROUND } from "./band.tsx";
import { Paragraphs, Section } from "./text.tsx";
import { TOPIC_NAMES, type Month, type NotableMonth, type Topic, type TopicName } from "./types.ts";
import { monthOf, periodText, plain } from "./words.ts";

type KnownTopic = Topic & { readonly topic: TopicName };

const REST_LABELS = { good: "restGood", busy: "restBusy", caution: "restCaution" } as const;

function monthLabel(topic: TopicName, kind: NotableMonth["kind"]): string {
  // 몸과 마음은 이름표가 다릅니다.
  return t(`toss-report.topic.month.label.${topic === "rest" ? REST_LABELS[kind] : kind}`);
}

export function Notable({ topic, month }: { readonly topic: TopicName; readonly month: NotableMonth }) {
  return (
    <div className="when-row">
      <p className="small quiet">{monthLabel(topic, month.kind)}</p>
      <p className="name">{periodText(month)}</p>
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

/** 열두 달 막대에서 눈여겨볼 달만 모습이 다릅니다. */
function TwelveMonths({ notable, months }: { readonly notable: readonly NotableMonth[]; readonly months: readonly Month[] }) {
  return (
    <div className="twelve" aria-hidden="true">
      {months.map(({ start, end }, index) => {
        const kind = notable.find((each) => each.start <= start && end <= each.end)?.kind;
        return <span key={start} className={kind}><i style={{ "--k": index } as CSSProperties} />{monthOf(start)}</span>;
      })}
    </div>
  );
}

/** 늦게 만든 리포트처럼 눈여겨볼 달이 없으면 주제 이름만 둡니다. */
export function TopicBand({ topic: { topic, notableMonths }, months }: { readonly topic: KnownTopic; readonly months: readonly Month[] }) {
  return (
    <Band ground={TOPIC_GROUND[topic]}>
      <h3 className="big">{t(`toss-report.topic.item.title.${topic}`)}</h3>
      {notableMonths.length > 0 && <TwelveMonths notable={notableMonths} months={months} />}
    </Band>
  );
}

export function TopicsPart({ topics, months }: { readonly topics: readonly Topic[]; readonly months: readonly Month[] }) {
  return (
    <div id="topics">
      <h2 className="spoken">{t("toss-report.topic.section.head")}</h2>
      {knownTopics(topics).map((topic) => (
        <Section key={topic.topic}>
          <TopicBand topic={topic} months={months} />
          <div className="text">
            <Paragraphs texts={topic.paragraphs} />
            {topic.notableMonths.map((month) => <Notable key={month.start} topic={topic.topic} month={month} />)}
          </div>
        </Section>
      ))}
    </div>
  );
}
