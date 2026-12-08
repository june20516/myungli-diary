// 허용 목록 계약 파일 대조: server가 내장하는 결과 id 목록이 design results.json, 대응표와 어긋나지 않게 막습니다(#1503).
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { QUIZ_RESULTS_PATH } from "../src/config/paths.ts";
import { buildQuizResults, serializeQuizResults, type QuizResults } from "../src/data/quiz-results.ts";
import { RESULTS } from "../src/tests/new-year-hobby/mapping.ts";

const file = readFileSync(QUIZ_RESULTS_PATH, "utf8");
const contract = JSON.parse(file) as QuizResults;
const expected = buildQuizResults();

// server 생성기가 거르는 형식(server spec 6절)과 같습니다.
const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

describe("셀프 테스트 허용 목록 계약", () => {
  test("파일이 생성 결과와 글자까지 같음(어긋나면 pnpm --filter social gen-quiz-results)", () => {
    expect(file).toBe(serializeQuizResults(expected));
  });

  test("테스트는 신년 취미, 신년 목표, 신년 목표 v2, 신년 취미 v2", () => {
    expect(Object.keys(contract.quizzes)).toEqual(["new-year-hobby", "new-year-resolution", "new-year-resolution-v2", "new-year-hobby-v2"]);
  });

  test("new-year-hobby-v2: 결과는 v1과 같음(AQ1, 문항만 줄임)", () => {
    expect(contract.quizzes["new-year-hobby-v2"]).toEqual(contract.quizzes["new-year-hobby"]);
  });

  test("new-year-resolution-v2: 결과는 v1과 같음(AQ1, 문항만 줄임)", () => {
    expect(contract.quizzes["new-year-resolution-v2"]).toEqual(contract.quizzes["new-year-resolution"]);
  });

  test.each(Object.entries(contract.quizzes))("%s: design results.json과 같은 순서의 결과 id", (testId, ids) => {
    expect(ids).toEqual(expected.quizzes[testId]);
  });

  test.each(Object.entries(contract.quizzes))("%s: 빈 목록이 아니고 id가 형식에 맞으며 중복 없음", (_testId, ids) => {
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id).toMatch(ID_PATTERN);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("new-year-hobby: 대응표 결과 목록과 같은 순서", () => {
    expect(contract.quizzes["new-year-hobby"]).toEqual(RESULTS.map((result) => result.id));
  });
});
