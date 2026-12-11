// 신년 취미 v2 데이터 대조(AQ1): 점수표가 v1에서 고른 부분 집합인지, writing v2 원고의 선택지 `map`이 고른 자리의 v1 원고 `map`과 같은지(AQ1-WB4),
// 문항 수, 선택지 수, 문항 글자 수가 기준(AQ1-R2) 이하인지(Endstate E2), 결과가 v1과 같은지 봅니다.
// 원고 `map`("레저 2 / 밖 1")은 writing의 줄임 표기라 해석하지 않고 v1 원고와 글자 그대로 견줍니다(v1 원고와 점수표는 new-year-hobby-data 테스트가 메모 표로 대조).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, test } from "vitest";
import { WRITING_SOCIAL_SOURCE_DIR } from "../src/config/paths.ts";
import { asArray, asObject, asString, type Json } from "../src/data/read.ts";
import { TEST_ID } from "../src/tests/new-year-hobby/client-data.ts";
import { loadNewYearHobby } from "../src/tests/new-year-hobby/load.ts";
import { QUESTIONS } from "../src/tests/new-year-hobby/mapping.ts";
import { QUESTIONS_V2, V2_PICKS } from "../src/tests/new-year-hobby/mapping-v2.ts";
import { MODEL, MODEL_V2 } from "../src/tests/new-year-hobby/model.ts";
import { TEST_ID_V2 } from "../src/tests/new-year-hobby/variants.ts";

/** 가지치기 기준(Ledger AQ1-R2, AQ1-R3). "평균 30자 안팎"은 33자 이하로 봅니다(AQ1-WB2). */
const AQ1_R2 = { maxQuestions: 12, minOptions: 2, maxOptions: 4, maxQuestionChars: 45, maxAverageQuestionChars: 33 } as const;
const chars = (text: string): number => [...text].length;

const v1 = loadNewYearHobby();
const v2 = loadNewYearHobby(TEST_ID_V2);

/** writing 원고 yaml의 문항마다 선택지 문장과 `map`. */
function sourceOptions(testId: string): { text: string; map: string }[][] {
  const source = asObject(parse(readFileSync(join(WRITING_SOCIAL_SOURCE_DIR, `${testId}.ko.yaml`), "utf8")) as Json, testId);
  return asArray(source.questions, "questions").map((question, index) =>
    asArray(asObject(question, `questions[${index}]`).options, `questions[${index}].options`).map((option, optionIndex) => {
      const entry = asObject(option, `questions[${index}].options[${optionIndex}]`);
      return { text: asString(entry.text, "text"), map: asString(entry.map, `questions[${index}].options[${optionIndex}].map`) };
    }),
  );
}

describe("v2 점수표는 v1 점수표의 부분 집합(AQ1-WB4)", () => {
  test("번호 목록대로 v1 문항과 선택지 점수를 그대로 가져옴", () => {
    expect(QUESTIONS_V2).toEqual(V2_PICKS.map((pick) => ({ choices: pick.options.map((option) => QUESTIONS[pick.question - 1]?.choices[option - 1]) })));
  });

  test("대분류, 결과, 얻는 것 가중치는 v1과 같고 사주 가점과 보정값만 따로", () => {
    const shared = (model: typeof MODEL) => ({ groups: model.groups, results: model.results, gainWeight: model.gainWeight });
    expect(shared(MODEL_V2)).toEqual(shared(MODEL));
    expect(MODEL_V2.sajuBonus).not.toEqual(MODEL.sajuBonus);
  });

  test("모든 대분류가 어떤 선택지에서든 점수를 받음", () => {
    const scored = new Set(MODEL_V2.questions.flatMap((question) => question.choices.flatMap((choice) => Object.keys(choice.groups))));
    expect(MODEL_V2.groups.filter((group) => !scored.has(group))).toEqual([]);
  });
});

describe("writing v2 원고와 점수표", () => {
  const v1Source = sourceOptions(TEST_ID);
  const v2Source = sourceOptions(TEST_ID_V2);

  test("원고 선택지 map이 고른 자리의 v1 원고 map과 문항, 선택지 순서까지 같음", () => {
    const expected = V2_PICKS.map((pick) => pick.options.map((option) => v1Source[pick.question - 1]?.[option - 1]?.map));
    expect(v2Source.map((options) => options.map((option) => option.map))).toEqual(expected);
  });

  test("생성물 문항과 선택지 문장이 원고와 같음", () => {
    expect(v2.questions.map((question) => question.options)).toEqual(v2Source.map((options) => options.map((option) => option.text)));
  });
});

describe("가지치기 기준(Endstate E2)", () => {
  test(`문항 ${AQ1_R2.maxQuestions}개 이하`, () => {
    expect(v2.questions.length).toBeLessThanOrEqual(AQ1_R2.maxQuestions);
  });

  test(`문항마다 선택지 ${AQ1_R2.minOptions}~${AQ1_R2.maxOptions}개`, () => {
    const outside = v2.questions.filter((question) => question.options.length < AQ1_R2.minOptions || question.options.length > AQ1_R2.maxOptions);
    expect(outside.map((question) => question.text)).toEqual([]);
  });

  test(`문항 글자 ${AQ1_R2.maxQuestionChars}자 이하, 평균 ${AQ1_R2.maxAverageQuestionChars}자 이하`, () => {
    expect(v2.questions.filter((question) => chars(question.text) > AQ1_R2.maxQuestionChars).map((question) => question.text)).toEqual([]);
    const average = v2.questions.reduce((sum, question) => sum + chars(question.text), 0) / v2.questions.length;
    expect(average).toBeLessThanOrEqual(AQ1_R2.maxAverageQuestionChars);
  });
});

/** 글 안의 띄어쓰기를 모두 지운 사본. v2 원고만 띄어쓰기를 바로잡을 수 있어(writing #1708 "자신 있는", v1은 AQ5 범위 밖) 결과 대조에서 띄어쓰기는 보지 않습니다(AQ5-WB1). */
function withoutSpaces<T>(value: T): T {
  return JSON.parse(JSON.stringify(value), (_key, item: unknown) => (typeof item === "string" ? item.replace(/\s+/g, "") : item)) as T;
}

describe("결과는 v1과 같음(문항만 줄임)", () => {
  test("결과 id, 이름, 문장, 그림과 궁합 줄이 띄어쓰기 말고 같음", () => {
    expect(withoutSpaces(v2.results)).toEqual(withoutSpaces(v1.results));
    expect(withoutSpaces(v2.pairs)).toEqual(withoutSpaces(v1.pairs));
    expect(v2.results.map((result) => result.id)).toEqual(v1.results.map((result) => result.id));
  });
});
