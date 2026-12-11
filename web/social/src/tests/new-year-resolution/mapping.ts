// 신년 목표 점수표(신년 목표 메모 1절 값 id, 2절 문항 표 20개, 십성 → 대상 표). 문장은 writing 생성물, 결과 이름과 그림은 design에서 옵니다.
// 브라우저에서도 판정에 쓰므로 Node API를 쓰지 않습니다.
import type { TenGod } from "@myungli/saju";
import type { GoalChoice } from "@myungli/quiz";

/** 대상 7(메모 1절 순서). 화면 이름은 writing `targets`. */
export const TARGETS = ["body", "money", "work", "study", "travel", "people", "mind"] as const;
export type TargetId = (typeof TARGETS)[number];

/** 이뤄 가는 방식 7(메모 1절 순서). 화면 이름은 writing `ways`. */
export const WAYS = ["godsaeng", "routine", "proof", "log", "crew", "restart", "easy"] as const;
export type WayId = (typeof WAYS)[number];

/** 선택지 점수 하나(대상과 방식). v2 자체 점수(mapping-v2.ts)도 이 모양으로 씁니다. */
export const choice = (targets: Partial<Record<TargetId, number>>, ways: Partial<Record<WayId, number>>): GoalChoice => ({ targets, ways });

/** 문항 20개. 문항과 선택지 순서는 writing 생성물 `questions[].options` 순서와 같고, 고정입니다(동점 처리가 순서를 씀). */
export const QUESTIONS: readonly (readonly GoalChoice[])[] = [
  // 1
  [
    choice({}, { easy: 1 }),
    choice({ body: 1 }, { godsaeng: 1 }),
    choice({}, { proof: 2 }),
    choice({ work: 2 }, { godsaeng: 2 }),
    choice({ money: 2 }, { easy: 1 }),
  ],
  // 2
  [
    choice({ work: 2 }, { godsaeng: 1 }),
    choice({ study: 1 }, { log: 2 }),
    choice({ work: 1 }, { proof: 2 }),
    choice({ people: 2 }, { crew: 2 }),
    choice({ work: 1 }, { restart: 2 }),
    choice({}, { easy: 2 }),
  ],
  // 3
  [
    choice({ money: 1 }, { routine: 1 }),
    choice({}, { easy: 1 }),
    choice({}, { easy: 2 }),
  ],
  // 4
  [
    choice({ travel: 2 }, {}),
    choice({}, { restart: 2 }),
    choice({ body: 1 }, { routine: 2 }),
    choice({ people: 2, mind: 1 }, {}),
    choice({ study: 2 }, {}),
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ travel: 1 }, { easy: 1 }),
  ],
  // 5
  [
    choice({ body: 1, travel: 1 }, {}),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ work: 1 }, { routine: 2 }),
  ],
  // 6
  [
    choice({}, { restart: 2 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({}, { log: 2 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({}, { godsaeng: 2 }),
    choice({ people: 2 }, { easy: 1 }),
    choice({ money: 2, people: 1 }, {}),
  ],
  // 7
  [
    choice({}, { log: 1, routine: 1 }),
    choice({}, { restart: 2 }),
    choice({ work: 1 }, { routine: 2 }),
    choice({ body: 2 }, { log: 1 }),
    choice({ mind: 2 }, {}),
    choice({}, { easy: 2 }),
  ],
  // 8
  [
    choice({}, { routine: 1 }),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, {}),
    choice({ work: 2 }, { godsaeng: 2 }),
    choice({ body: 1 }, { easy: 2 }),
  ],
  // 9
  [
    choice({}, { log: 2 }),
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({ travel: 2 }, { restart: 1 }),
    choice({ study: 2 }, { log: 1 }),
    choice({}, { proof: 2 }),
    choice({ mind: 1 }, { easy: 2 }),
  ],
  // 10
  [
    choice({}, { godsaeng: 1 }),
    choice({ travel: 2 }, { log: 1 }),
    choice({ travel: 1 }, { proof: 2 }),
    choice({ money: 2 }, { crew: 1 }),
    choice({}, { routine: 2 }),
    choice({ people: 2 }, { easy: 1 }),
  ],
  // 11
  [
    choice({ study: 2 }, { routine: 2 }),
    choice({ work: 2 }, { log: 1 }),
    choice({ people: 2 }, {}),
    choice({ travel: 2 }, {}),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ money: 2 }, { routine: 1 }),
    choice({ body: 1 }, { proof: 2 }),
    choice({ study: 1 }, { restart: 2 }),
  ],
  // 12
  [
    choice({}, { routine: 2 }),
    choice({}, { log: 1 }),
    choice({}, { easy: 2 }),
    choice({}, { restart: 2 }),
    choice({}, { routine: 1, easy: 1 }),
    choice({ money: 2 }, {}),
  ],
  // 13
  [
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ money: 2 }, { log: 1 }),
    choice({ study: 2 }, { routine: 1 }),
    choice({ travel: 2 }, {}),
    choice({ people: 2 }, { crew: 1 }),
    choice({ work: 1 }, { log: 2 }),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ people: 1 }, { proof: 2 }),
  ],
  // 14
  [
    choice({}, { crew: 2 }),
    choice({ people: 1 }, { proof: 2 }),
    choice({ people: 2 }, {}),
    choice({}, { easy: 2 }),
    choice({ people: 1 }, { restart: 2 }),
    choice({ study: 2 }, {}),
    choice({ money: 2 }, {}),
    choice({ people: 1 }, { log: 2 }),
  ],
  // 15
  [
    choice({}, { routine: 1 }),
    choice({ study: 2 }, {}),
    choice({ people: 1 }, { proof: 1 }),
    choice({ mind: 1 }, { log: 1 }),
    choice({}, { proof: 2 }),
  ],
  // 16
  [
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, { crew: 1 }),
    choice({ travel: 2 }, { restart: 1 }),
    choice({ people: 1, mind: 1 }, {}),
    choice({ work: 1 }, { log: 1 }),
    choice({ mind: 2 }, { easy: 1 }),
  ],
  // 17
  [
    choice({ study: 2 }, {}),
    choice({}, { log: 2 }),
    choice({ body: 1 }, { godsaeng: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, {}),
    choice({ travel: 1 }, { proof: 1 }),
    choice({ mind: 1 }, { easy: 2 }),
  ],
  // 18
  [
    choice({ work: 2 }, { log: 1 }),
    choice({ mind: 2 }, {}),
    choice({ people: 2 }, { crew: 1 }),
    choice({ work: 1 }, { routine: 2 }),
    choice({ body: 2 }, { routine: 1 }),
    choice({ study: 2 }, {}),
    choice({}, { easy: 1 }),
  ],
  // 19
  [
    choice({}, { restart: 2 }),
    choice({ study: 1 }, { log: 1 }),
    choice({}, { godsaeng: 2 }),
    choice({}, { easy: 2 }),
  ],
  // 20
  [
    choice({ work: 2 }, { routine: 1 }),
    choice({ travel: 2 }, {}),
    choice({ money: 2 }, {}),
    choice({ mind: 2 }, { log: 1 }),
    choice({ body: 2 }, { log: 2 }),
    choice({ travel: 1, people: 1 }, {}),
    choice({}, {}),
    choice({ study: 2 }, { restart: 1 }),
  ],
];

/** 십성 → 올해 기운 대상(메모 2절). */
export const TEN_GOD_TARGET: Readonly<Record<TenGod, TargetId>> = {
  BIGYEON: "body",
  GEOPJAE: "people",
  SIKSIN: "mind",
  SANGGWAN: "travel",
  PYEONJAE: "money",
  JEONGJAE: "money",
  PYEONGWAN: "work",
  JEONGGWAN: "work",
  PYEONIN: "study",
  JEONGIN: "study",
};

/** 십성 한글 이름. writing 생성물 `year.<병음>.ding`, `ji`에 쓰인 형태와 같습니다. */
export const TEN_GOD_LABEL: Readonly<Record<TenGod, string>> = {
  BIGYEON: "비견",
  GEOPJAE: "겁재",
  SIKSIN: "식신",
  SANGGWAN: "상관",
  PYEONJAE: "편재",
  JEONGJAE: "정재",
  PYEONGWAN: "편관",
  JEONGGWAN: "정관",
  PYEONIN: "편인",
  JEONGIN: "정인",
};
