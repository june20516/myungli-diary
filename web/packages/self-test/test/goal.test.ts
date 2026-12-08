import { describe, expect, test } from "vitest";
import { goalMaxScores, judgeGoal, wayEvidence, type GoalChoice, type GoalModel } from "../src/index.ts";

const choice = (targets: GoalChoice["targets"], ways: GoalChoice["ways"] = {}): GoalChoice => ({ targets, ways });

// 대상 a b c d, 방식 x y. 대상마다 최대 점수가 10이라 점수가 0.1 단위로 정확히 떨어집니다.
const MODEL: GoalModel = {
  targets: ["a", "b", "c", "d"],
  ways: ["x", "y"],
  luckBonus: 0.1,
  questions: [
    [choice({ a: 6 }, { x: 3 }), choice({ b: 5 }, { y: 2 }), choice({ c: 5 }, { x: 1, y: 1 }), choice({ d: 5 }), choice({})],
    [choice({ a: 4 }, { x: 2 }), choice({ b: 5 }, { y: 3 }), choice({ c: 5 }, { x: 1, y: 2 }), choice({ d: 5 }), choice({})],
  ],
};

describe("goalMaxScores", () => {
  test("문항마다 값별 최고 선택지 점수를 더함", () => {
    expect(goalMaxScores(MODEL)).toEqual({ targets: { a: 10, b: 10, c: 10, d: 10 }, ways: { x: 5, y: 5 } });
  });

  test("최대 점수가 0인 값이 있으면 throw", () => {
    expect(() => goalMaxScores({ ...MODEL, targets: [...MODEL.targets, "e"] })).toThrow("e");
  });
});

describe("judgeGoal 점수와 동점", () => {
  test("점수는 최대 점수로 나눈 값", () => {
    const result = judgeGoal(MODEL, [0, 1], null);
    expect(result.targetScores).toEqual({ a: 0.6, b: 0.5, c: 0, d: 0 });
    expect(result.wayScores).toEqual({ x: 3 / 5, y: 3 / 5 });
  });

  test("동점이면 처음 점수를 받은 문항이 앞인 값(표 순서가 아님)", () => {
    // b와 d가 같은 0.5. b는 1번 문항, d는 2번 문항에서 처음 받음
    expect(judgeGoal(MODEL, [1, 3], null)).toMatchObject({ mine: "b", side: "d" });
    // d가 1번 문항, b가 2번 문항이면 d가 앞(표에서는 b가 앞인데도)
    expect(judgeGoal(MODEL, [3, 1], null)).toMatchObject({ mine: "d", side: "b" });
  });

  test("최대 점수가 달라도 같은 비율(1/3과 3/9)은 동점 규칙으로 가림", () => {
    // 최대: a 3, b 9. 고른 답에서 a 1점(1/3), b 3점(3/9)
    const build = (first: readonly GoalChoice[], third: readonly GoalChoice[]): GoalModel => ({
      targets: ["a", "b"],
      ways: ["x"],
      luckBonus: 0.1,
      questions: [first, [choice({ b: 3 }, { x: 1 }), choice({})], third],
    });
    // a가 1번 문항, b가 2번 문항에서 처음 받음 → a가 앞(표 순서도 a)
    const aFirst = build([choice({ a: 1 }), choice({ b: 3 }), choice({})], [choice({ a: 2 }), choice({ b: 3 }), choice({})]);
    expect(judgeGoal(aFirst, [0, 0, 2], null)).toMatchObject({ mine: "a", side: "b" });
    // b가 1번 문항, a가 3번 문항에서 처음 받음 → b가 앞(표 순서는 a가 앞인데도)
    const bFirst = build([choice({ a: 2 }), choice({ b: 3 }), choice({})], [choice({ a: 1 }), choice({ b: 3 }), choice({})]);
    expect(judgeGoal(bFirst, [1, 1, 0], null)).toMatchObject({ mine: "b", side: "a" });
  });

  test("방식도 같은 동점 규칙: 처음 점수를 받은 문항이 앞", () => {
    // x 3/5, y 3/5 로 같음. x는 1번 문항, y는 2번 문항
    expect(judgeGoal(MODEL, [0, 1], null).way).toBe("x");
    // y 3/5, x 3/5. y가 1번 문항
    expect(judgeGoal(MODEL, [1, 0], null).way).toBe("y");
  });

  test("점수를 받은 값이 못 받은 값보다 앞, 못 받은 값끼리는 표 순서", () => {
    expect(judgeGoal(MODEL, [3, 4], null)).toMatchObject({ mine: "d", side: "a" });
  });

  test("대상 점수가 모두 0이면 표 순서 첫 값이 내 대상, 둘째가 곁, throw하지 않음", () => {
    expect(judgeGoal(MODEL, [4, 4], null)).toMatchObject({ mine: "a", main: "a", side: "b", goalCase: "none", luck: null });
    expect(judgeGoal(MODEL, [4, 4], null).resultId).toBe("a-x");
    // 운 대상이 있어도 판정함. 운 대상 둘 다 0점이면 정(앞) 쪽, 0 + 가점이 내 대상 0보다 커서 운이 주
    expect(judgeGoal(MODEL, [4, 4], ["c", "d"])).toMatchObject({ mine: "a", luck: "c", main: "c", side: "a", goalCase: "luck" });
  });
});

describe("judgeGoal 사주", () => {
  test("none: 주는 내 대상, 곁은 답 2위, 운 없음, 결과 id는 주-방식", () => {
    expect(judgeGoal(MODEL, [0, 1], null)).toMatchObject({ goalCase: "none", main: "a", side: "b", mine: "a", luck: null, way: "x", resultId: "a-x" });
  });

  test("match: 운 대상이 내 대상이면 곁 없음", () => {
    expect(judgeGoal(MODEL, [0, 4], ["a", "b"])).toMatchObject({ goalCase: "match", main: "a", side: null, luck: "a" });
  });

  test("운 대상은 두 값 중 점수가 높은 쪽(기가 높으면 기)", () => {
    expect(judgeGoal(MODEL, [0, 1], ["c", "b"])).toMatchObject({ luck: "b", mine: "a" });
  });

  test("answer: 운 + 가점이 내 대상보다 낮으면 답이 주, 운이 곁", () => {
    // a 0.6, b 0.5. 0.5 + 0.1 = 0.6 이라 같음 → 내 대상이 주(가점 경계)
    expect(judgeGoal(MODEL, [0, 1], ["b", "c"])).toMatchObject({ goalCase: "answer", main: "a", side: "b", luck: "b", resultId: "a-x" });
  });

  test("가점 경계의 부동소수 오차: 0.2 + 0.1 = 0.3 이면 내 대상이 주", () => {
    // 최대 점수 10. 운 b 2점, 내 대상 a 3점
    const model: GoalModel = {
      ...MODEL,
      ways: ["x"],
      targets: ["a", "b", "c"],
      questions: [
        [choice({ a: 3 }), choice({ b: 8 })],
        [choice({ a: 7 }), choice({ b: 2 })],
        [choice({ c: 10 }, { x: 1 }), choice({})],
      ],
    };
    expect(0.2 + 0.1).toBeGreaterThan(0.3);
    expect(judgeGoal(model, [0, 1, 1], ["b", "c"])).toMatchObject({ goalCase: "answer", main: "a", side: "b" });
  });

  test("luck: 운 + 가점이 내 대상보다 높으면 운이 주, 답이 곁", () => {
    const model: GoalModel = { ...MODEL, luckBonus: 0.2 };
    expect(judgeGoal(model, [0, 1], ["b", "c"])).toMatchObject({ goalCase: "luck", main: "b", side: "a", mine: "a", luck: "b", resultId: "b-x" });
  });

  test("운 대상 둘의 점수가 같으면 정(丁) 쪽, 그 쪽이 내 대상이 아니면 일치로 보지 않고 가점으로 견줌", () => {
    // b d 같은 0.5, 내 대상은 b. 정이 d
    expect(judgeGoal(MODEL, [1, 3], ["d", "b"])).toMatchObject({ mine: "b", luck: "d", goalCase: "luck", main: "d", side: "b" });
    // 정이 b(내 대상)면 일치
    expect(judgeGoal(MODEL, [1, 3], ["b", "d"])).toMatchObject({ luck: "b", goalCase: "match", side: null });
    // 둘 다 0점이고 정이 내 대상이 아님 → 정 쪽, 가점으로 견줘 답이 주
    expect(judgeGoal(MODEL, [0, 4], ["c", "d"])).toMatchObject({ luck: "c", goalCase: "answer", main: "a", side: "c" });
  });
});

describe("judgeGoal 입력 오류", () => {
  test("답 길이가 문항 수와 다르면 throw", () => {
    expect(() => judgeGoal(MODEL, [0], null)).toThrow("답 1개");
    expect(() => judgeGoal(MODEL, [0, 0, 0], null)).toThrow("답 3개");
  });

  test("선택지 번호가 없거나 정수가 아니면 throw", () => {
    expect(() => judgeGoal(MODEL, [0, 5], null)).toThrow("문항 2");
    expect(() => judgeGoal(MODEL, [-1, 0], null)).toThrow("문항 1");
    expect(() => judgeGoal(MODEL, [0.5, 0], null)).toThrow("문항 1");
  });

  test("운 대상이 모델에 없거나 서로 같으면 throw", () => {
    expect(() => judgeGoal(MODEL, [0, 0], ["a", "z"])).toThrow("운 대상");
    expect(() => judgeGoal(MODEL, [0, 0], ["z", "a"])).toThrow("운 대상");
    expect(() => judgeGoal(MODEL, [0, 0], ["a", "a"])).toThrow("운 대상");
  });
});

describe("wayEvidence", () => {
  const MANY: GoalModel = {
    ...MODEL,
    questions: [MODEL.questions[0] ?? [], MODEL.questions[1] ?? [], MODEL.questions[0] ?? [], MODEL.questions[1] ?? []],
  };

  test("점수 내림차순, 같으면 문항 순서, 0부터 센 번호", () => {
    // 문항 0 x1(선택 2), 문항 1 x2(선택 0), 문항 2 x3(선택 0), 문항 3 x2(선택 0)
    expect(wayEvidence(MANY, [2, 0, 0, 0], "x")).toEqual([
      { question: 2, option: 0, points: 3 },
      { question: 1, option: 0, points: 2 },
      { question: 3, option: 0, points: 2 },
    ]);
  });

  test("limit까지만 자름", () => {
    expect(wayEvidence(MANY, [2, 0, 0, 0], "x", 1)).toEqual([{ question: 2, option: 0, points: 3 }]);
    expect(wayEvidence(MANY, [2, 0, 0, 0], "x", 4)).toHaveLength(4);
  });

  test("점수를 준 답이 1개나 2개뿐이면 그 수만큼만", () => {
    expect(wayEvidence(MODEL, [0, 4], "x")).toEqual([{ question: 0, option: 0, points: 3 }]);
    expect(wayEvidence(MODEL, [0, 0], "x")).toEqual([
      { question: 0, option: 0, points: 3 },
      { question: 1, option: 0, points: 2 },
    ]);
    expect(wayEvidence(MODEL, [3, 4], "x")).toEqual([]);
  });

  test("답이 틀리면 throw", () => {
    expect(() => wayEvidence(MODEL, [0], "x")).toThrow("답 1개");
    expect(() => wayEvidence(MODEL, [0, 9], "x")).toThrow("문항 2");
  });
});
