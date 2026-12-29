import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Read } from "../src/report/text.tsx";
import type { RenderedText } from "../src/report/types.ts";
import { leadAndRest } from "../src/report/words.ts";

const textOf = (leadCount: number | undefined, ...pieces: string[]): RenderedText =>
  ({ segments: pieces.map((text) => ({ text })), ...(leadCount === undefined ? {} : { leadCount }) });

test("첫 문장과 풀이로 나누고, 풀이 앞의 띄어쓰기는 지움", () => {
  expect(leadAndRest(textOf(1, "배울 일이 많아요.", " 자격증과 인연이 깊어요.", " ", "천천히 가요.")))
    .toEqual({ lead: "배울 일이 많아요.", rest: "자격증과 인연이 깊어요. 천천히 가요." });
});

test("첫 문장이 여러 조각이면 모두 이음", () => {
  expect(leadAndRest(textOf(2, "올해는 ", "78일이 잘 풀려요.", " 나머지는 평소 같아요.")))
    .toEqual({ lead: "올해는 78일이 잘 풀려요.", rest: "나머지는 평소 같아요." });
});

test("한 문장뿐이면 첫 문장만", () => {
  expect(leadAndRest(textOf(1, "한 문장이에요."))).toEqual({ lead: "한 문장이에요.", rest: "" });
  expect(renderToStaticMarkup(<Read text={textOf(1, "한 문장이에요.")} />)).toBe('<p class="first">한 문장이에요.</p>');
});

test("전에 만든 리포트에는 leadCount가 없어 한 단락", () => {
  expect(renderToStaticMarkup(<Read text={textOf(undefined, "앞 문장.", " 뒤 문장.")} />)).toBe('<p class="read">앞 문장. 뒤 문장.</p>');
});

test("나눈 글은 두 단락", () => {
  expect(renderToStaticMarkup(<Read text={textOf(1, "앞 문장.", " 뒤 문장.")} />)).toBe('<p class="first">앞 문장.</p><p class="read rest">뒤 문장.</p>');
});
