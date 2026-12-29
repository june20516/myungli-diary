import { t } from "../copy/ko.ts";
import { Paragraphs, Part } from "./text.tsx";
import type { NotableMonth, Topic } from "./types.ts";
import { periodText, plain } from "./words.ts";

const KNOWN = ["work", "money", "people", "rest"] as const;
type KnownTopic = (typeof KNOWN)[number];

const REST_LABELS = { good: "restGood", busy: "restBusy", caution: "restCaution" } as const;

function monthLabel(topic: KnownTopic, kind: NotableMonth["kind"]): string {
  // 몸과 마음은 이름표가 다릅니다.
  return t(`toss-report.topic.month.label.${topic === "rest" ? REST_LABELS[kind] : kind}`);
}

export function Notable({ topic, month }: { readonly topic: KnownTopic; readonly month: NotableMonth }) {
  return (
    <div className={`notable ${month.kind}`}>
      <p className="label">{monthLabel(topic, month.kind)}</p>
      <p className="when">{periodText(month)}</p>
      {month.text !== undefined && <p className="read-s">{plain(month.text)}</p>}
    </div>
  );
}

/** 화면이 아는 주제만. */
export function knownTopics(topics: readonly Topic[]) {
  return topics.flatMap((each) => {
    const topic = KNOWN.find((name) => name === each.topic);
    return topic === undefined ? [] : [{ ...each, topic }];
  });
}

export function TopicsPart({ topics }: { readonly topics: readonly Topic[] }) {
  return (
    <Part id="topics" title={t("toss-report.topic.section.head")}>
      {knownTopics(topics).map(({ topic, paragraphs, notableMonths }) => (
        <article key={topic} className="topic">
          <h3 className="subtitle">{t(`toss-report.topic.item.title.${topic}`)}</h3>
          <Paragraphs texts={paragraphs} />
          {notableMonths.map((month) => <Notable key={month.start} topic={topic} month={month} />)}
        </article>
      ))}
    </Part>
  );
}
