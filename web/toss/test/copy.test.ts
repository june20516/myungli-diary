import { expect, test } from "vitest";
import { findD93 } from "@myungli/site-kit";
import manuscript from "@writing/generated/toss/ko.json";
import { createText } from "../src/copy/text.ts";

const t = createText({ a: { text: "{name}의 리포트" }, b: { on: "켜짐", off: "꺼짐" } });

test("글이 하나면 자리, 여럿이면 자리.경우로 찾고 빈칸을 채움", () => {
  expect(t("a", { name: "가람" })).toBe("가람의 리포트");
  expect(t("b.on")).toBe("켜짐");
  expect(() => t("a")).toThrow("{name}");
});

test("원고에 D93 글자가 없음", () => {
  expect(findD93(JSON.stringify(manuscript))).toEqual([]);
});
