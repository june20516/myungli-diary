import { t } from "../copy/ko.ts";
import { Paragraphs, Part } from "./text.tsx";
import type { NotableMonth, Topic } from "./types.ts";
import { periodText, plain } from "./words.ts";

const KNOWN = ["work", "money", "people", "rest"] as const;
type KnownTopic = (typeof KNOWN)[number];

function monthLabel(topic: KnownTopic, kind: NotableMonth["kind"]): string {
  // 몸과 마음은 이름표가 다릅니다.
  if (topic === "rest" && kind !== "busy") return t(`toss-report.topic.month.rest-${kind}.label`);
  return t(`toss-report.topic.month.${kind}.label`);
}

function Notable({ topic, month }: { readonly topic: KnownTopic; readonly month: NotableMonth }) {
  return (
    <div className={`notable ${month.kind}`}>
      <p className="label">{monthLabel(topic, month.kind)}</p>
      <p className="when">{periodText(month)}</p>
      {month.text !== undefined && <p className="read-s">{plain(month.text)}</p>}
    </div>
  );
}

export function TopicsPart({ topics }: { readonly topics: readonly Topic[] }) {
  const known = topics.flatMap((each) => {
    const topic = KNOWN.find((name) => name === each.topic);
    return topic === undefined ? [] : [{ ...each, topic }];
  });
  return (
    <Part id="topics" title={t("toss-report.topic.section.head")}>
      {known.map(({ topic, paragraphs, notableMonths }) => (
        <article key={topic} className="topic">
          <h3 className="subtitle">{t(`toss-report.topic.item.${topic}.title`)}</h3>
          <Paragraphs texts={paragraphs} />
          {notableMonths.map((month) => <Notable key={month.start} topic={topic} month={month} />)}
        </article>
      ))}
    </Part>
  );
}
