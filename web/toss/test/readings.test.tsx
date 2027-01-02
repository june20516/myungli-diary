import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { REPORTS } from "../preview/reports.ts";
import { ReadingsPart, SpecialRead, specialItems, type SpecialItem } from "../src/report/special.tsx";
import { knownTags } from "../src/report/tags.ts";
import type { NewYearReport, RenderedText } from "../src/report/types.ts";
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

test("나눌 자리를 모르거나 한 문장뿐인 앞 리포트에서는 글 전체", () => {
  const [item] = itemsOf(REPORTS.early);
  if (item === undefined) throw new Error("견본에 특별한 날이 없음");
  const withText = (text: RenderedText) => readingOf({ ...item, text });
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }], leadCount: 1 })).toBe("책을 펼쳐 보세요.");
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }, { text: " 배움이 느는 날이에요." }] })).toBe("책을 펼쳐 보세요. 배움이 느는 날이에요.");
  expect(withText({ segments: [{ text: "책을 펼쳐 보세요." }, { text: " 배움이 느는 날이에요." }], leadCount: 1 })).toBe("배움이 느는 날이에요.");
});
