// 시안이 함께 쓰는 것. 새 글은 자리를 보려는 가안이고 문구는 writing이 정한다.
// ?who=0~5(지우 이름표 넷, 엄마 둘, 가람 셋, 민호 넷, 서연 하나, 정우 없음), ?at=3(그 장면부터)
const query = new URLSearchParams(location.search);
const who = Number(query.get("who") ?? 0), report = REPORTS[who] ?? { ...REPORTS[4], name: "정우" }, year = report.newYear;
const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches || query.has("still");
const text = (rendered) => rendered.segments.map((segment) => segment.text).join("");
const utc = (date) => new Date(`${date}T00:00:00Z`);
const DAY = 864e5, WEEK = "일월화수목금토";
const indexOf = (date) => Math.round((utc(date) - utc(year.start)) / DAY);
const md = (date) => `${utc(date).getUTCMonth() + 1}월 ${utc(date).getUTCDate()}일`;
const weekday = (date) => `${WEEK[utc(date).getUTCDay()]}요일`;
/** 첫 문장과 나머지. 실제로는 server가 나눠 준다. */
const split = (words) => { const at = words.search(/[.?!] /); return at < 0 ? [words, ""] : [words.slice(0, at + 1), words.slice(at + 2)]; };
const DIRECTION = { n: ["북쪽", 0, -1], ne: ["북동쪽", .7, -.7], e: ["동쪽", 1, 0], se: ["남동쪽", .7, .7], s: ["남쪽", 0, 1], sw: ["남서쪽", -.7, .7], w: ["서쪽", -1, 0], nw: ["북서쪽", -.7, -.7] };
const levels = year.calendar.days.map((day) => day.luckLevel);

/** 이 사람의 이름표. 갈래, 말, 날짜, 드는 날의 수, 유난한 정도가 함께 온다. 값은 시안용 가상이다(#1927 core 조사의 모양). */
const veryGood = year.calendar.days.filter((day) => day.luckLevel === "very_good" && day.date < "2028").map((day) => day.date);
const pick = (...at) => at.map((n) => veryGood[Math.floor((n / 52) * veryGood.length)]);
const later = (date, days) => new Date(utc(date).getTime() + days * DAY).toISOString().slice(0, 10);
const LABELS = [
  [{ family: "move", name: "떠나면 풀리는 날", dates: pick(9, 25, 41), count: 28, oneIn: 14 }, { family: "eyes", name: "사람들 눈에 띄는 날", dates: pick(5, 18, 33), count: 32, oneIn: 11 }, { family: "deep", name: "혼자 깊이 빠지는 날", dates: pick(12, 30, 47), count: 6, oneIn: 5 }, { family: "span", name: "나의 황금 연휴", range: [pick(22)[0], later(pick(22)[0], 4)], count: 5, oneIn: 5 }],
  [{ family: "helper", name: "한 해 내내 도와줄 사람이 있는 해", whole: true, count: 366, oneIn: 3 }, { family: "fresh", name: "묵은 일을 털고 다시 시작하는 날", dates: pick(14, 38), count: 2, oneIn: 3 }],
  [{ family: "money", name: "솜씨가 벌이로 이어지는 날", dates: pick(7, 26, 44), count: 11, oneIn: 16 }, { family: "make", name: "만들고 말하고 맛있게 먹는 날", dates: pick(3, 20, 36), count: 12, oneIn: 9 }, { family: "learn", name: "배우고 도움받는 날", dates: pick(10, 28, 50), count: 12, oneIn: 6 }],
  [{ family: "people", name: "마지막 조각이 맞는 날", dates: pick(8, 24, 40), count: 27, oneIn: 21 }, { family: "work", name: "인정받는 날", dates: pick(4, 19, 35), count: 17, oneIn: 12 }, { family: "span", name: "마음 놓고 벌여도 되는 기간", range: [pick(15)[0], later(pick(15)[0], 31)], count: 32, oneIn: 9 }, { family: "deep", name: "혼자 깊이 빠지는 날", dates: pick(11, 29, 45), count: 29, oneIn: 8 }],
  [{ family: "eyes", name: "사람들 눈에 띄는 날", dates: pick(6, 21, 39), count: 32, oneIn: 11 }],
][who] ?? [];
const HOWMANY = (label) => (label.whole ? "한 해 내내" : label.range ? `${label.count}일 이어져요` : `한 해에 ${label.count}번`);
const RARE = (label) => `이만큼 드는 사람은 약 ${label.oneIn}명 중 1명`;

/** 작은 그림문자. 금빛의 수는 드는 날의 비율을 따른다 */
function icon(label, size, dots = 90) {
  const lit = Math.max(3, Math.round(dots * Math.min(1, label.count / 60)));
  const [r, on, off] = [5.2, "var(--lit,#ffd27a)", "var(--off,rgba(255,255,255,.34))"];
  return `<svg class="icon" width="${size}" height="${size}" viewBox="-108 -108 216 216" aria-hidden="true">${FIGURE[label.family](dots).map(([x, y], k) => `<circle cx="${(x * 100).toFixed(1)}" cy="${(y * 100).toFixed(1)}" r="${r}" fill="${k < lit ? on : off}"/>`).join("")}</svg>`;
}

const { best, trip } = year.specialDays;
const goodDays = year.calendar.counts.good + year.calendar.counts.veryGood;
const strongMonths = year.months.filter((month) => month.flow === "good");
const people = (n) => `약 ${n.toLocaleString("ko")}명 중 1명`;
const scenes = [
  { kind: "open", title: `${report.name}의 2027년`, line: "점 하나가 하루예요. 366일이 모였어요." },
  { kind: "title", over: "2027년은", title: text(year.theme.title), line: split(text(year.headline))[0] },
  strongMonths.length && { kind: "flow", over: "힘이 붙는 달", title: `열두 달 가운데 ${["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟"][strongMonths.length]} 번`, line: "위로 올라간 달에 하고 싶던 일을 두세요." },
  { kind: "count", over: "잘 풀리는 날", title: `${goodDays}일`, line: `조심할 날 ${year.calendar.counts.caution}일은 바깥에 있어요.` },
  ...LABELS.map((label) => ({ kind: "label", over: HOWMANY(label), title: label.name, line: RARE(label), label })),
  trip && { kind: "trip", over: "여행 가기 좋은 날", title: `${md(trip.start)} ~ ${md(trip.end)}`, line: `${DIRECTION[trip.direction][0]}으로 떠나기 좋아요.`, trip },
  best && { kind: "best", over: "2027년에 가장 좋은 날", title: `${md(best.date)} ${weekday(best.date)}`, line: split(text(best.text))[0], date: best.date },
  year.rarity && { kind: "rarity", over: "같은 2027년을 만나는 사람", title: people(year.rarity.oneIn), line: "태어난 날의 글자와 올해가 만나는 모양이 이만큼 드물어요." },
  { kind: "end", over: `${report.name}의 2027년`, title: text(year.theme.title), line: "" },
].filter(Boolean);
