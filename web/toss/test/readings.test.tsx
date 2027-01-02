import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { REPORTS } from "../preview/reports.ts";
import { t } from "../src/copy/ko.ts";
import { Overview } from "../src/report/overview.tsx";
import { ReadingsPart, SpecialRead, specialItems, type SpecialItem } from "../src/report/special.tsx";
import { knownTags } from "../src/report/tags.ts";
import type { NewYearReport, RenderedText } from "../src/report/types.ts";
import { joinedOf, whenText } from "../src/report/when-words.ts";
import { madeOn } from "../src/report/when.ts";
import { leadAndRest } from "../src/report/words.ts";
import { blocksOf } from "../src/save/blocks.tsx";

const itemsOf = (report: NewYearReport) => specialItems(report, knownTags(report.tags), madeOn(report));
const readingOf = (item: SpecialItem) => /<p class="rest">([^<]*)<\/p>/.exec(renderToStaticMarkup(<SpecialRead item={item} cautions={[]} />))?.[1];

test("특별한 날의 풀이는 비지 않고, 목록에서 말한 할 일을 되풀이하지 않음(화면과 파일)", () => {
  for (const report of Object.values(REPORTS)) {
    const items = itemsOf(report);
    const screen = renderToStaticMarkup(<ReadingsPart report={report} items={items} today={madeOn(report)} />);
    const inFile = renderToStaticMarkup(<>{blocksOf(report).map(({ content }, index) => <div key={index}>{content}</div>)}</>);
    for (const item of items) {
      const reading = readingOf(item);
      expect(reading).toBeTruthy();
      for (const html of [screen, inFile]) expect(html).toContain(`<p class="rest">${reading ?? ""}</p>`);
      const split = leadAndRest(item.text);
      if (split !== null && split.rest !== "") expect(screen).not.toContain(split.lead);
    }
  }
});

test("날이 여럿인 이름의 묶음말은 모아 보는 곳의 그 이름으로 이어지고, 파일에서는 글자만", () => {
  const report = REPORTS.busy;
  const items = itemsOf(report);
  const screen = renderToStaticMarkup(<><Overview report={report} items={items} today={madeOn(report)} /><ReadingsPart report={report} items={items} today={madeOn(report)} /></>);
  const many = items.filter(({ when }) => when.stretches.length > 1 && joinedOf(when.stretches) === null);
  expect(many.length).toBeGreaterThan(0);
  for (const { when } of many) {
    expect(screen).toContain(`<li id="dates-${when.key}" tabindex="-1">`);
    expect(screen).toContain(`href="#dates-${when.key}" class="to-dates" aria-label="${whenText(when) ?? ""}, ${when.title}, ${t("toss-report.special.all.way.label.todo")}"`);
  }
  expect(screen.match(/href="#dates-/g)).toHaveLength(many.length);
  expect(renderToStaticMarkup(<>{blocksOf(report).map(({ content }, index) => <div key={index}>{content}</div>)}</>)).not.toContain("<a ");
});

test("나눌 자리를 모르거나 한 문장뿐인 앞 리포트에서는 글 전체", () => {
  const [item] = itemsOf(REPORTS.early);
  if (item === undefined) throw new Error("견본에 특별한 날이 없음");
  const withText = (text: RenderedText) => readingOf({ ...item, text });
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }], leadCount: 1 })).toBe("책을 펼쳐 보세요.");
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }, { text: " 배움이 느는 날이에요." }] })).toBe("책을 펼쳐 보세요. 배움이 느는 날이에요.");
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }, { text: " 배움이 느는 날이에요." }], leadCount: 1 })).toBe("배움이 느는 날이에요.");
});
