// 신년 취미 대응표(신년 취미 메모 1절 결과 49개, 2절 문항 대응). 문장은 writing 생성물, 결과 이름과 그림은 design에서 옵니다.
// 브라우저에서도 판정에 쓰므로 Node API를 쓰지 않습니다.
import type { Element } from "@myungli/saju";
import type { Axis, ChoiceMapping, QuestionMapping, ResultProfile } from "@myungli/self-test";

/** 대분류 id는 design `results.json` categories[].id, 순서도 같습니다. */
export const GROUPS = ["leisure", "sports", "martial-arts", "social", "craft", "food", "self-growth"] as const;
export type GroupId = (typeof GROUPS)[number];

/** 얻는 것: 체력, 마음, 경험, 성장, 사람. */
export const GAINS = ["stamina", "mind", "experience", "growth", "people"] as const;
export type Gain = (typeof GAINS)[number];

type Row = readonly [id: string, together: number, outdoor: number, gain: Gain, cost: number, prep: number, element: Element];

const TABLE: Readonly<Record<GroupId, readonly Row[]>> = {
  leisure: [
    ["hiking", 0.5, 1, "stamina", 0, 0, "wood"],
    ["camping", 1, 1, "mind", 1, 1, "earth"],
    ["travel", 0.5, 1, "experience", 1, 1, "water"],
    ["surfing", 0, 1, "experience", 0.5, 1, "water"],
    ["skiing", 1, 1, "experience", 1, 1, "water"],
    ["snowboarding", 1, 1, "people", 1, 1, "water"],
    ["fishing", 0, 1, "mind", 0.5, 1, "water"],
  ],
  sports: [
    ["running", 0, 1, "stamina", 0, 0, "wood"],
    ["gym", 0, 0, "stamina", 0.5, 0, "metal"],
    ["climbing", 1, 0, "experience", 0.5, 0, "metal"],
    ["golf", 1, 1, "people", 1, 1, "metal"],
    ["tennis", 1, 1, "stamina", 0.5, 1, "metal"],
    ["swimming", 0, 0, "stamina", 0.5, 1, "water"],
    ["pilates", 0, 0, "mind", 1, 0, "earth"],
  ],
  "martial-arts": [
    ["taekwondo", 1, 0, "stamina", 0, 0, "fire"],
    ["jiujitsu", 1, 0, "people", 0.5, 1, "metal"],
    ["boxing", 0, 0, "mind", 0.5, 0, "fire"],
    ["kickboxing", 0, 0, "stamina", 0.5, 0, "fire"],
    ["kendo", 0, 0, "growth", 0.5, 1, "metal"],
    ["judo", 1, 0, "stamina", 0, 1, "metal"],
    ["hapkido", 1, 0, "growth", 0, 0, "metal"],
  ],
  social: [
    ["office-band", 1, 0, "growth", 0.5, 1, "fire"],
    ["dance", 1, 0, "stamina", 0.5, 0, "fire"],
    ["futsal", 1, 1, "stamina", 0, 0, "fire"],
    ["badminton", 0.5, 0, "stamina", 0, 0, "fire"],
    ["book-club", 1, 0, "growth", 0, 0, "wood"],
    ["board-game", 1, 0, "people", 0, 0, "fire"],
    ["escape-room", 1, 0, "experience", 0.5, 0, "fire"],
  ],
  craft: [
    ["knitting", 0, 0, "mind", 0, 0, "wood"],
    ["pottery", 0.5, 0, "mind", 0.5, 1, "earth"],
    ["drawing", 0, 0, "growth", 0, 0, "wood"],
    ["photography", 0.5, 1, "experience", 1, 0, "fire"],
    ["calligraphy", 0, 0, "mind", 0, 1, "wood"],
    ["guitar", 0, 0, "growth", 0.5, 1, "wood"],
    ["piano", 0, 0, "growth", 1, 1, "earth"],
  ],
  food: [
    ["baking", 0.5, 0, "experience", 0.5, 1, "earth"],
    ["cooking", 0.5, 0, "growth", 0, 0, "earth"],
    ["home-cafe", 0, 0, "mind", 0, 0, "water"],
    ["tea", 0, 0, "mind", 0.5, 1, "earth"],
    ["dessert", 0.5, 1, "experience", 0.5, 0, "earth"],
    ["wine", 1, 0, "people", 1, 1, "water"],
    ["whisky", 0, 0, "experience", 1, 1, "water"],
  ],
  "self-growth": [
    ["reading", 0, 0, "mind", 0, 0, "wood"],
    ["language", 0.5, 0, "growth", 0.5, 1, "wood"],
    ["transcribing", 0, 0, "mind", 0, 1, "water"],
    ["writing", 0, 0, "growth", 0, 0, "water"],
    ["coding", 0, 0, "growth", 0.5, 1, "metal"],
    ["certificate", 0, 0, "growth", 1, 1, "metal"],
    ["investing", 0.5, 0, "growth", 0, 0, "earth"],
  ],
};

export const RESULTS: readonly ResultProfile[] = GROUPS.flatMap((group) =>
  TABLE[group].map(([id, together, outdoor, gain, cost, prep, element]) => ({
    id,
    group,
    axes: { together, outdoor, cost, prep },
    gain,
    element,
  })),
);

type Scores = Partial<Record<GroupId, number>>;
type Signals = Partial<Record<Axis, number>>;
const choice = (groups: Scores, axes: Signals = {}, gains: readonly Gain[] = []): ChoiceMapping => ({ groups, axes, gains });
const question = (...choices: ChoiceMapping[]): QuestionMapping => ({ choices });

/** 문항 13개. 선택지 순서는 writing 생성물 `questions[].options` 순서와 같습니다. */
export const QUESTIONS: readonly QuestionMapping[] = [
  // 1 스트레스가 쌓이면
  question(
    choice({ leisure: 2 }, { outdoor: 1 }),
    choice({ sports: 2 }, {}, ["stamina"]),
    choice({ "martial-arts": 2 }, {}, ["mind"]),
    choice({ social: 2 }, { together: 1 }),
    choice({ craft: 2 }, { together: 0 }),
    choice({ food: 2 }, {}, ["mind"]),
    choice({ "self-growth": 2 }, { prep: 1 }),
  ),
  // 2 화가 나면
  question(
    choice({ "martial-arts": 1, sports: 1 }, {}, ["mind"]),
    choice({ leisure: 1, sports: 1 }, { outdoor: 1 }),
    choice({ social: 1, food: 1 }, { together: 1 }, ["people"]),
    choice({ "self-growth": 1, craft: 1 }, { together: 0 }),
  ),
  // 3 밤길을 혼자 걸을 때
  question(
    choice({ "martial-arts": 2 }, {}, ["growth"]),
    choice({ leisure: 1, craft: 1 }, { together: 0, outdoor: 1 }),
    choice({ social: 1 }, { together: 1 }),
    choice({ food: 1 }, {}, ["people"]),
    choice({ sports: 1, "self-growth": 1 }),
  ),
  // 4 카페에서 고르는 메뉴
  question(
    choice({ "self-growth": 1, sports: 1 }, { prep: 0 }),
    choice({ food: 2 }, { prep: 1 }),
    choice({ leisure: 1, social: 1 }, {}, ["experience"]),
    choice({ sports: 1, "martial-arts": 1 }, {}, ["stamina"]),
    choice({ craft: 1, food: 1 }, {}, ["mind"]),
  ),
  // 5 사진첩에 제일 많은 것
  question(
    choice({ leisure: 2 }, { outdoor: 1 }),
    choice({ food: 2 }, {}, ["experience"]),
    choice({ social: 2 }, { together: 1 }),
    choice({ sports: 1, "martial-arts": 1 }, {}, ["stamina"]),
    choice({ craft: 2 }, {}, ["growth"]),
    choice({ "self-growth": 2 }, { prep: 1 }),
  ),
  // 6 갑자기 생긴 돈
  question(
    choice({ "self-growth": 1 }, { cost: 0 }),
    choice({ food: 1, social: 1 }, { cost: 0.5 }, ["experience"]),
    choice({ craft: 1, sports: 1 }, { cost: 1 }),
    choice({ leisure: 1 }, { cost: 1, outdoor: 1 }),
    choice({ "martial-arts": 1, "self-growth": 1 }, { cost: 0.5 }, ["growth"]),
  ),
  // 7 혼밥 레벨
  question(choice({}, { together: 0 }), choice({}, { together: 0.5 }), choice({}, { together: 1 })),
  // 8 단톡방 알림
  question(choice({ social: 1 }, { together: 1 }), choice({}, { together: 0.5 }), choice({}, { together: 0 })),
  // 9 여행 숙소에 도착하면
  question(choice({}, { outdoor: 0 }, ["mind"]), choice({}, { outdoor: 1 }, ["experience"])),
  // 10 요즘 입에 붙은 말
  question(
    choice({}, {}, ["stamina"]),
    choice({}, {}, ["mind"]),
    choice({}, {}, ["experience"]),
    choice({}, {}, ["growth"]),
    choice({}, {}, ["people"]),
  ),
  // 11 가구 조립 설명서
  question(choice({}, { prep: 0 }), choice({}, { prep: 1 })),
  // 12 새 게임의 튜토리얼
  question(choice({}, { prep: 0 }), choice({}, { prep: 1 })),
  // 13 남들은 잘 모르는데 나는 잘 아는 것
  question(
    choice({ leisure: 2 }, { outdoor: 1 }),
    choice({ sports: 2 }, {}, ["stamina"]),
    choice({ "martial-arts": 2 }, { together: 1 }),
    choice({ social: 2 }, {}, ["people"]),
    choice({ craft: 2 }, {}, ["growth"]),
    choice({ food: 2 }, {}, ["mind"]),
    choice({ "self-growth": 2 }, { prep: 1 }),
  ),
];

/** 거리의 얻는 것 항 무게(메모 2절 3). */
export const GAIN_WEIGHT = 1.5;
