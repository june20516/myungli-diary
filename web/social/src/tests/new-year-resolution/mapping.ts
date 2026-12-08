// 신년 목표 점수표(신년 목표 메모 1절 값 id, 2절 문항 표 20개, 십성 → 대상 표). 문장은 writing 생성물, 결과 이름과 그림은 design에서 옵니다.
// 브라우저에서도 판정에 쓰므로 Node API를 쓰지 않습니다.
import type { TenGod } from "@myungli/saju";
import type { GoalChoice } from "@myungli/self-test";

/** 대상 7(메모 1절 순서). 화면 이름은 writing `targets`. */
export const TARGETS = ["body", "money", "work", "study", "travel", "people", "mind"] as const;
export type TargetId = (typeof TARGETS)[number];

/** 이뤄 가는 방식 7(메모 1절 순서). 화면 이름은 writing `ways`. */
export const WAYS = ["godsaeng", "routine", "proof", "log", "crew", "restart", "easy"] as const;
export type WayId = (typeof WAYS)[number];

const choice = (targets: Partial<Record<TargetId, number>>, ways: Partial<Record<WayId, number>>): GoalChoice => ({ targets, ways });

/** 문항 20개. 문항과 선택지 순서는 writing 생성물 `questions[].options` 순서와 같고, 고정입니다(동점 처리가 순서를 씀). */
export const QUESTIONS: readonly (readonly GoalChoice[])[] = [
  // 1 편의점 문 앞에서 비가 갑자기 쏟아지는데 우산이 없다
  [
    choice({}, { easy: 1 }),
    choice({ body: 1 }, { godsaeng: 1 }),
    choice({}, { proof: 2 }),
    choice({ work: 2 }, { godsaeng: 2 }),
    choice({ money: 2 }, { easy: 1 }),
  ],
  // 2 조별 과제에서 내 포지션은 주로..
  [
    choice({ work: 2 }, { godsaeng: 1 }),
    choice({ study: 1 }, { log: 2 }),
    choice({ work: 1 }, { proof: 2 }),
    choice({ people: 2 }, { crew: 2 }),
    choice({ work: 1 }, { restart: 2 }),
    choice({}, { easy: 2 }),
  ],
  // 3 밖에 있는데 휴대폰 배터리가 10% 남았다
  [
    choice({ money: 1 }, { routine: 1 }),
    choice({}, { easy: 1 }),
    choice({}, { easy: 2 }),
  ],
  // 4 마법 학교에 입학했다. 첫 학기에 꼭 듣고 싶은 수업은..
  [
    choice({ travel: 2 }, {}),
    choice({}, { restart: 2 }),
    choice({ body: 1 }, { routine: 2 }),
    choice({ people: 2, mind: 1 }, {}),
    choice({ study: 2 }, {}),
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ travel: 1 }, { easy: 1 }),
  ],
  // 5 주말 오후 집콕 중, 첫눈이 내린다
  [
    choice({ body: 1, travel: 1 }, {}),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ work: 1 }, { routine: 2 }),
  ],
  // 6 친구들과 노래방에 갔다. 내 역할은..
  [
    choice({}, { restart: 2 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({}, { log: 2 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({}, { godsaeng: 2 }),
    choice({ people: 2 }, { easy: 1 }),
    choice({ money: 2, people: 1 }, {}),
  ],
  // 7 내 휴대폰 홈 화면의 상태는..
  [
    choice({}, { log: 1, routine: 1 }),
    choice({}, { restart: 2 }),
    choice({ work: 1 }, { routine: 2 }),
    choice({ body: 2 }, { log: 1 }),
    choice({ mind: 2 }, {}),
    choice({}, { easy: 2 }),
  ],
  // 8 저녁 8시, 동네가 통째로 정전됐다. 복구까지 한 시간쯤 걸린다는데, 휴대폰 데이터도 다 써서 인터넷도 안 된다
  [
    choice({}, { routine: 1 }),
    choice({ mind: 2 }, { easy: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, {}),
    choice({ work: 2 }, { godsaeng: 2 }),
    choice({ body: 1 }, { easy: 2 }),
  ],
  // 9 드디어 좀비 사태가 터졌다. 나의 생존법은..
  [
    choice({}, { log: 2 }),
    choice({ body: 2 }, { godsaeng: 1 }),
    choice({ people: 1 }, { crew: 2 }),
    choice({ travel: 2 }, { restart: 1 }),
    choice({ study: 2 }, { log: 1 }),
    choice({}, { proof: 2 }),
    choice({ mind: 1 }, { easy: 2 }),
  ],
  // 10 친구들과 여행을 떠날 때 내 역할은..
  [
    choice({}, { godsaeng: 1 }),
    choice({ travel: 2 }, { log: 1 }),
    choice({ travel: 1 }, { proof: 2 }),
    choice({ money: 2 }, { crew: 1 }),
    choice({}, { routine: 2 }),
    choice({ people: 2 }, { easy: 1 }),
  ],
  // 11 퇴근 지하철, 40분은 서서 가야 한다. 이 시간에 나는..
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
  // 12 미용실 의자에 앉았다. "어떻게 해 드릴까요?"라는 질문에 나는..
  [
    choice({}, { routine: 2 }),
    choice({}, { log: 1 }),
    choice({}, { easy: 2 }),
    choice({}, { restart: 2 }),
    choice({}, { routine: 1, easy: 1 }),
    choice({ money: 2 }, {}),
  ],
  // 13 조선 시대에 태어났다면 내 직업은 아마..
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
  // 14 찐친들 단톡방에서 나의 역할은..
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
  // 15 재밌게 본 영화가 끝나고 크레디트가 올라가고 있다
  [
    choice({}, { routine: 1 }),
    choice({ study: 2 }, {}),
    choice({ people: 1 }, { proof: 1 }),
    choice({ mind: 1 }, { log: 1 }),
    choice({}, { proof: 2 }),
  ],
  // 16 오랜만에 만난 친구가 "나 요즘 너무 지쳤어"라고 말할 때 나는..
  [
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, { crew: 1 }),
    choice({ travel: 2 }, { restart: 1 }),
    choice({ people: 1, mind: 1 }, {}),
    choice({ work: 1 }, { log: 1 }),
    choice({ mind: 2 }, { easy: 1 }),
  ],
  // 17 무인도에서 한 달 휴가! 숙소와 식사는 다 준비돼 있다. 하나만 더 챙길 수 있다면..
  [
    choice({ study: 2 }, {}),
    choice({}, { log: 2 }),
    choice({ body: 1 }, { godsaeng: 1 }),
    choice({ people: 2 }, { crew: 1 }),
    choice({ body: 2 }, {}),
    choice({ travel: 1 }, { proof: 1 }),
    choice({ mind: 1 }, { easy: 2 }),
  ],
  // 18 아침에 회사나 학교에 도착해 자리에 앉으면 제일 먼저..
  [
    choice({ work: 2 }, { log: 1 }),
    choice({ mind: 2 }, {}),
    choice({ people: 2 }, { crew: 1 }),
    choice({ work: 1 }, { routine: 2 }),
    choice({ body: 2 }, { routine: 1 }),
    choice({ study: 2 }, {}),
    choice({}, { easy: 1 }),
  ],
  // 19 친구들이 처음 보는 보드게임을 꺼냈다. 규칙이 꽤 복잡하다
  [
    choice({}, { restart: 2 }),
    choice({ study: 1 }, { log: 1 }),
    choice({}, { godsaeng: 2 }),
    choice({}, { easy: 2 }),
  ],
  // 20 내 휴대폰 메모장에 제일 많은 메모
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
