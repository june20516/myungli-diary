// 신년 목표 v2 데이터 대조(AQ1): 점수표가 v1에서 고른 부분 집합인지, writing v2 원고의 선택지 `map`과 같은지(AQ1-WB1),
// 문항 수, 선택지 수, 문항 글자 수가 기준(AQ1-R2) 이하인지(Endstate E2), 결과가 v1과 같은지 봅니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { describe, expect, test } from "vitest";
import { goalMaxScores } from "@myungli/quiz";
import { WRITING_SOCIAL_SOURCE_DIR } from "../src/config/paths.ts";
import { asArray, asObject, asString, type Json } from "../src/data/read.ts";
import { loadNewYearResolution } from "../src/tests/new-year-resolution/load.ts";
import { QUESTIONS } from "../src/tests/new-year-resolution/mapping.ts";
import { QUESTIONS_V2, V2_PICKS } from "../src/tests/new-year-resolution/mapping-v2.ts";
import { pickQuestions } from "../src/tests/pick.ts";
import { MODEL, MODEL_V2 } from "../src/tests/new-year-resolution/model.ts";
import { TEST_ID_V2 } from "../src/tests/new-year-resolution/variants.ts";
import { parseScore } from "../src/tests/new-year-resolution/score-text.ts";

/** 가지치기 기준(Ledger AQ1-R2, AQ1-R3). "평균 30자 안팎"은 33자 이하로 봅니다(AQ1-WB2). */
const AQ1_R2 = { maxQuestions: 12, minOptions: 2, maxOptions: 4, maxQuestionChars: 45, maxAverageQuestionChars: 33 } as const;
const chars = (text: string): number => [...text].length;

const v1 = loadNewYearResolution();
const v2 = loadNewYearResolution(TEST_ID_V2);

describe("v2 점수표는 v1에서 고른 점수와 v2 자체 점수(AQ1-WB1, AQ6-CR1)", () => {
  test("번호는 v1 문항과 선택지 점수를 그대로, 자체 점수는 그 값", () => {
    expect(QUESTIONS_V2).toEqual(V2_PICKS.map((pick) => pick.options.map((option) => (typeof option === "number" ? QUESTIONS[pick.question - 1]?.[option - 1] : option.own))));
  });

  test("자체 점수 사이에서도 번호끼리는 v1 순서", () => {
    const [first, second, third] = QUESTIONS[0] ?? [];
    if (first === undefined || second === undefined || third === undefined) throw new Error("v1 문항 1");
    expect(pickQuestions(QUESTIONS, [{ question: 1, options: [{ own: third }, 2, 3] }])).toEqual([[third, second, third]]);
    expect(() => pickQuestions(QUESTIONS, [{ question: 1, options: [3, { own: first }, 2] }])).toThrow("선택지 번호 순서: 3 뒤 2");
  });

  test("대상, 방식, 가점은 v1과 같음", () => {
    expect({ ...MODEL_V2, questions: [] }).toEqual({ ...MODEL, questions: [] });
  });

  test("없는 번호와 순서가 어긋난 번호는 막음", () => {
    expect(() => pickQuestions(QUESTIONS, [{ question: 21, options: [1] }])).toThrow("v1 문항 21 없음");
    expect(() => pickQuestions(QUESTIONS, [{ question: 3, options: [4] }])).toThrow("v1 문항 3에 선택지 4 없음");
    expect(() => pickQuestions(QUESTIONS, [{ question: 2, options: [1] }, { question: 2, options: [2] }])).toThrow("v1 문항 2을 두 번 고름");
    // 문항 차례는 화면 차례라 v1 번호 순서와 달라도 됩니다(AQ2 하루 흐름).
    expect(pickQuestions(QUESTIONS, [{ question: 2, options: [1] }, { question: 1, options: [1] }])).toEqual([[QUESTIONS[1]?.[0]], [QUESTIONS[0]?.[0]]]);
    expect(() => pickQuestions(QUESTIONS, [{ question: 1, options: [2, 1] }])).toThrow("선택지 번호 순서");
  });

  test("대상 7과 방식 7 모두 점수를 받을 기회가 있음(메모 2절 판정 7)", () => {
    const max = goalMaxScores(MODEL_V2);
    for (const value of [...MODEL_V2.targets, ...MODEL_V2.ways]) expect(max.targets[value] ?? max.ways[value], value).toBeGreaterThan(0);
  });
});

describe("writing v2 원고와 점수표", () => {
  const source = asObject(parse(readFileSync(join(WRITING_SOCIAL_SOURCE_DIR, `${TEST_ID_V2}.ko.yaml`), "utf8")) as Json, "yaml");
  const sourceQuestions = asArray(source.questions, "questions").map((question, index) =>
    asArray(asObject(question, `questions[${index}]`).options, `questions[${index}].options`).map((option, optionIndex) => {
      const entry = asObject(option, `questions[${index}].options[${optionIndex}]`);
      return { text: asString(entry.text, "text"), map: asString(entry.map, `questions[${index}].options[${optionIndex}].map`) };
    }),
  );

  test("원고 선택지 map이 점수표와 문항, 선택지 순서까지 같음", () => {
    expect(sourceQuestions.map((options) => options.map((option) => parseScore(option.map)))).toEqual(QUESTIONS_V2);
  });

  test("생성물 문항과 선택지 문장이 원고와 같음", () => {
    expect(v2.questions.map((question) => question.options)).toEqual(sourceQuestions.map((options) => options.map((option) => option.text)));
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

describe("결과 49개는 v1과 같은 자리(AQ2-WR3: 이름과 문장은 v2 원고)", () => {
  const slot = (result: (typeof v1.results)[number]) => ({ id: result.id, target: result.target, way: result.way, imagePath: result.imagePath });

  test("결과 id, 대상, 실천 스타일, 그림이 같음", () => {
    expect(v2.results.map(slot)).toEqual(v1.results.map(slot));
  });
});
