// 장면마다 붙는 스티커의 목록. 자리와 폭은 정사각형 무대의 백분율(왼쪽 위가 0, 0)이다. 그리는 법과 바탕은 여기에 없다.
// 소품은 정사각형 칸에 맞춰 넣는다(object-fit: contain).
// 스티커: { sheep | prop | crowd | word | hanja | arrow, x, y, width, turn, color?, on? }

const TURNS = [-9, 6, -4, 9, -7, 4, 8, -6];
const turnOf = (i) => TURNS[i % TURNS.length];
const ARROW = { n: 0, e: 90, s: 180, sw: 225, w: 270 };
/** 양 그림의 높이 / 폭. 그림을 더하거나 바꾸면 여기도 고친다(test_toss_story.py가 파일과 맞춰 본다) */
const SHEEP_RATIO = {
  back: 1.116, calendar: 0.924, cheer: 1.016, chew: 0.973, desk: 1.197, friends: 0.703, front: 1.129, jump: 1.171, look: 1.223, nap: 0.718,
  note: 1.199, piggy: 1.201, star: 1.229, stretch: 1.278, trip: 1.188, umbrella: 1.272, walk: 1.154, wave: 1.099, wow: 1.225,
};
/** 양의 발이 닿는 높이. 아래의 글에 닿지 않게, 기울 때 내려오는 만큼을 남긴다 */
const FLOOR = 98;
/** 양을 바닥에 세운다. 위로 top, 옆으로 x부터 width까지를 넘지 않는 가장 큰 크기 */
function standing(sheep, { x, top, width: widest }, turn) {
  const width = Math.min(widest, (FLOOR - top) / SHEEP_RATIO[sheep]);
  return { sheep, x: x + (widest - width) / 2, y: FLOOR - width * SHEEP_RATIO[sheep], width, turn };
}

const inside = (cell, zone) => cell.x + cell.size > zone.x && cell.x < zone.x + zone.width && cell.y + cell.size > zone.y && cell.y < zone.y + zone.height;

/** 한 변이 size인 칸을 벽돌처럼 어긋나게 깔고, zone에 걸리는 칸을 뺀다 */
function bricks(size, zone) {
  const cells = [];
  for (let row = 0; (row + 1) * size <= 100; row++) {
    for (let x = row % 2 ? size / 2 : 0; x + size <= 100.01; x += size) cells.push({ x, y: row * size, size });
  }
  return cells.filter((cell) => !inside(cell, zone));
}
/** zone을 비켜 count개가 모두 들어가는 가장 큰 칸 */
function cellsBeside(count, zone) {
  for (let size = 40; ; size -= 0.5) {
    const cells = bricks(size, zone);
    if (cells.length >= count) return cells.slice(0, count);
  }
}
/** 양 하나와, 그 양을 비켜 붙는 소품 count개 */
function counted(prop, sheep, count) {
  const standingSheep = standing(sheep, { x: 45, top: 42, width: 55 }, 3);
  const { x, y } = standingSheep;
  const cells = cellsBeside(count, { x, y, width: 100 - x, height: 100 - y });
  return [...cells.map((cell, i) => ({ prop, ...inCell(cell, 1, i) })), standingSheep];
}
/** 무리: 뒤에서 앞으로 겹치는 다섯 줄. 양 옆이 무대 밖으로 나간다 */
const flock = () => Array.from({ length: 5 }, (_, row) => Array.from({ length: 8 }, (_, i) => ({ x: -16 + i * 16.5 - (row % 2) * 8, y: row * 17, width: 24 }))).flat();
/** 칸의 가운데에 칸 크기의 share만큼으로 붙인다 */
const inCell = ({ x, y, size }, share, i) => ({ x: x + (size * (1 - share)) / 2, y: y + (size * (1 - share)) / 2, width: size * share, turn: turnOf(i) });

/** 일곱이면 넷과 셋으로 두 줄. 세 줄이면 웅크린 양을 덮는다 */
const twoRows = (props) => props.map((prop, i) => ({ prop, x: (i % 4) * 25 + (i < 4 ? 0 : 12.5), y: i < 4 ? 0 : 25, width: 24, turn: turnOf(i) }));

const pictures = {
  open: () => [
    { sheep: "front", x: 14, y: 10, width: 72, turn: -3 },
    { hanja: "丁", x: 1, y: 60, width: 27, turn: -10, color: "hot" },
    { hanja: "未", x: 73, y: 57, width: 27, turn: 9, color: "sun" },
  ],
  theme: () => [
    { sheep: "chew", x: 13, y: 14, width: 78, turn: 3 },
    { prop: "balloons", x: 0, y: 0, width: 34, turn: -8 },
  ],
  // 스티커 하나가 하루(달을 세는 이름표는 한 달)
  tag: ({ prop, sheep = "chew", count }) => (count
    ? counted(prop, sheep, count)
    : [standing(sheep, { x: 4, top: 26, width: 70 }, -3), { prop, x: 60, y: 2, width: 38, turn: 8 }]),
  trip: ({ direction }) => [
    { sheep: "trip", x: 20, y: 4, width: 78, turn: 3 },
    { arrow: ARROW[direction], x: 0, y: 2, width: 32, turn: 0, color: "blue" },
  ],
  best: ({ prop, weekday }) => [
    standing("star", { x: 3, top: 10, width: 74 }, -4),
    { prop, x: 63, y: 2, width: 36, turn: 9 },
    { word: weekday, x: 55, y: 74, width: 43, turn: -6, color: "sun" },
  ],
  // 흰 양 무리 가운데 붉은 양 하나. 서로 겹치고 화면 밖까지 이어져 세는 것으로 읽히지 않는다
  rarity: () => [
    ...flock().map((spot, i) => ({ crowd: true, ...spot, turn: turnOf(i) / 2 })),
    { sheep: "wow", x: 21, y: 16, width: 58, turn: 0 },
  ],
  // 이 사람이 받은 소품이 모두 모인다
  end: ({ props }) => [
    ...(props.length > 6 ? twoRows(props) : props.map((prop, i) => ({ prop, x: (i % 3) * 33 + (props.length < 3 ? 17 : 0), y: Math.floor(i / 3) * 27, width: props.length > 3 ? 27 : 33, turn: turnOf(i) }))),
    standing("nap", { x: 9, top: props.length > 3 ? 50 : 38, width: 80 }, -2),
  ],
};

/** 양 하나와 둘레의 소품 일곱 자리. 일곱째는 발 아래 */
const AROUND = [[0, 4, -9], [72, 0, 8], [0, 66, 6], [73, 64, -7], [0, 35, 5], [73, 32, -5], [37, 74, 4]];
const surrounded = (sheep, width, props) => [
  ...props.map((prop, i) => ({ prop, x: AROUND[i][0], y: AROUND[i][1], width: 27, turn: AROUND[i][2] })),
  { sheep, x: (100 - width) / 2, y: 13, width, turn: -3 },
];
Object.assign(pictures, {
  home: () => surrounded("jump", 64, ["cup", "suitcase", "gift", "clover"]),
  making: () => [{ sheep: "chew", x: 8, y: 14, width: 84, turn: 0 }],
  share: ({ props }) => surrounded("jump", 64, props),
  // 본문의 장 머리: 양 하나와, 있으면 그 장의 소품 하나
  chapter: ({ sheep, prop }) => (prop
    ? [{ sheep, x: 0, y: 14, width: 80, turn: -3 }, { prop, x: 56, y: 0, width: 44, turn: 8 }]
    : [{ sheep, x: 4, y: 4, width: 92, turn: -2 }]),
  alone: ({ prop }) => [{ prop, x: 4, y: 4, width: 92, turn: -4 }],
});

/** 바탕의 옅기(0이 가장 진함). 진한 장면이 잇따르지 않게 해서 눈을 쉬게 한다 */
const CALM = { open: 0, theme: 0.45, trip: 0.5, best: 0.1, rarity: 0.6, end: 0.3 };
export const calmOf = (kind, tagIndex = 0) => CALM[kind] ?? (tagIndex % 2 ? 0.55 : 0.2);

/** 이름표마다 양의 자세. own은 그 이름표의 자세(props.json의 sheep)이고, 없거나 이미 나왔으면 차례로 다른 자세를 쓴다 */
export function posesOf(owns, others) {
  const used = new Set();
  return owns.map((own) => {
    const pose = own && !used.has(own) ? own : others.find((one) => !used.has(one)) ?? "chew";
    used.add(pose);
    return pose;
  });
}

export const pictureOf = ({ kind, ...values }) => pictures[kind](values);
