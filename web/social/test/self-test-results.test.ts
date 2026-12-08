// 허용 목록 계약 파일 대조: server가 내장하는 결과 id 목록이 design results.json, 대응표와 어긋나지 않게 막습니다(#1503).
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { SELF_TEST_RESULTS_PATH } from "../src/config/paths.ts";
import { buildSelfTestResults, serializeSelfTestResults, type SelfTestResults } from "../src/data/self-test-results.ts";
import { RESULTS } from "../src/tests/new-year-hobby/mapping.ts";

const file = readFileSync(SELF_TEST_RESULTS_PATH, "utf8");
const contract = JSON.parse(file) as SelfTestResults;
const expected = buildSelfTestResults();

// server 생성기가 거르는 형식(server spec 6절)과 같습니다.
const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

describe("셀프 테스트 허용 목록 계약", () => {
  test("파일이 생성 결과와 글자까지 같음(어긋나면 pnpm --filter social gen-self-test-results)", () => {
    expect(file).toBe(serializeSelfTestResults(expected));
  });

  test("테스트는 신년 취미와 신년 목표 둘", () => {
    expect(Object.keys(contract.tests)).toEqual(["new-year-hobby", "new-year-resolution"]);
  });

  test.each(Object.entries(contract.tests))("%s: design results.json과 같은 순서의 결과 id", (testId, ids) => {
    expect(ids).toEqual(expected.tests[testId]);
  });

  test.each(Object.entries(contract.tests))("%s: 빈 목록이 아니고 id가 형식에 맞으며 중복 없음", (_testId, ids) => {
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id).toMatch(ID_PATTERN);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("new-year-hobby: 대응표 결과 목록과 같은 순서", () => {
    expect(contract.tests["new-year-hobby"]).toEqual(RESULTS.map((result) => result.id));
  });
});
