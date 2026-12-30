// 본문과 파일이 함께 쓰는 그림과 글. 새 문구는 자리를 보려는 가안이고 writing이 정한다.
import { pictureOf, posesOf } from "../../web/toss/story/picture.js";
import { PROPS, propOf, stickers } from "../2026-12-30-toss-story/draw.js";

export const query = new URLSearchParams(location.search);
const STEM = { gap: "甲갑wood", eul: "乙을wood", byeong: "丙병fire", jeong: "丁정fire", mu: "戊무earth", gi: "己기earth", gyeong: "庚경metal", sin: "辛신metal", im: "壬임water", gye: "癸계water" };
const BRANCH = { ja: "子자water", chuk: "丑축earth", in: "寅인wood", myo: "卯묘wood", jin: "辰진earth", sa: "巳사fire", o: "午오fire", mi: "未미earth", shin: "申신metal", yu: "酉유metal", sul: "戌술earth", hae: "亥해water" };
const ELEMENT = { wood: "목", fire: "화", earth: "토", metal: "금", water: "수" };
const PLACE = { hour: "태어난 시간", day: "태어난 날", month: "태어난 달", year: "태어난 해" };
export const TOPIC = { work: ["일", "--violet"], money: ["돈", "--sun"], people: ["관계", "--mint"], rest: ["몸과 마음", "--night"] };
const KIND = { good: "잘 풀리는 달", busy: "챙길 것이 많은 달", caution: "조심할 달" };
const REST_KIND = { good: "몸이 가벼운 달", busy: "머리가 바쁜 달", caution: "몸을 아끼면 좋은 달" };
export const FLOW = { good: "힘이 붙는 달", neutral: "무난한 달", caution: "힘을 아낄 달" };
export const DIRECTION = { n: "북쪽", e: "동쪽", s: "남쪽", sw: "남서쪽", w: "서쪽" };
export const LEVELS = [["very_good", "아주 잘 풀리는 날", "veryGood"], ["good", "잘 풀리는 날", "good"], ["neutral", "무난한 날", "neutral"], ["caution", "조심할 날", "caution"]];
const LEVEL_NAME = Object.fromEntries(LEVELS);
const NTH = ["첫", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];

export const when = (condition, markup) => (condition ? markup() : "");
const join = (segments) => segments.map(({ text }) => text).join("");
export const text = ({ segments }) => join(segments);
export function told({ segments, leadCount = 0 }) {
  const lead = join(segments.slice(0, leadCount)), rest = join(segments.slice(leadCount)).trim();
  return `${when(lead, () => `<p class="first">${lead}</p>`)}${when(rest, () => `<p class="rest">${rest}</p>`)}`;
}
export const both = (rendered) => `<div>${told(rendered)}</div>`;
export const at = (iso) => new Date(`${iso}T00:00:00Z`);
export const monthOf = (iso) => at(iso).getUTCMonth() + 1;
export const day = (iso) => `${monthOf(iso)}월 ${at(iso).getUTCDate()}일`;
export const weekday = (iso) => `${"일월화수목금토"[at(iso).getUTCDay()]}요일`;
export const range = ({ start, end }) => `${day(start)} ~ ${day(end)}`;
export const crowd = ({ oneIn, under }) => (under ? `${oneIn.toLocaleString("ko")}명 중 1명도 안 돼요` : `약 ${oneIn.toLocaleString("ko")}명 중 1명`);
const chip = (code) => `<span class="chip ${code.slice(2)}"><b lang="ko-Hani">${code[0]}</b>${code[1]}</span>`;

export const picture = (values) => stickers(pictureOf(values), false);
export const chapterSheep = (chapter, prop) => picture({ kind: "chapter", sheep: PROPS.chapters[chapter] ?? chapter, prop });
/** 막은 장마다 다른 곳을 잘라 색이 달라지게 한다 */
const CUTS = ["0% 0%", "100% 20%", "0% 55%", "100% 75%", "50% 100%", "60% 0%"];
let cut = 0;
/** 장의 머리. ground가 없으면 무지갯빛 막 */
export function head(words, figure, ground) {
  const light = ["--sun", "--mint"].includes(ground);
  return `<div class="head ${ground ? `band ${light ? "on-ink" : ""}` : "film"}" ${when(ground, () => `style="--ground:var(${ground})"`)}${when(!ground, () => `style="--at:${CUTS[cut++ % CUTS.length]}"`)}><div class="words">${words}</div>${figure}</div>`;
}

/** 등급마다 선의 [위 끝, 높이]. 기준선은 28이고 전체 높이는 44 */
const LINE = { very_good: [2, 26], good: [14, 14], neutral: [26, 2], caution: [28, 14] };
const line = (level, x, width, k = 0, extra = "") => `<rect class="day ${level} ${extra}" x="${x}" y="${LINE[level][0]}" width="${width}" height="${LINE[level][1]}" style="--k:${k};--base:${level === "caution" ? "0%" : "100%"}"/>`;
const mark = (level) => `<svg class="glyph" viewBox="0 0 8 44" preserveAspectRatio="none" aria-hidden="true">${line(level, 0, 8)}</svg>`;
/** 달의 흐름도 하루와 같은 그림으로 */
const FLOW_MARK = { good: "very_good", neutral: "neutral", caution: "caution" };
export const flowTone = (flow, words = FLOW[flow]) => `<p class="tone small">${mark(FLOW_MARK[flow])}${words}</p>`;
export const levelTone = (level) => `<p class="tone small">${mark(level)}${LEVEL_NAME[level]}</p>`;
export const levelKey = () => `<p class="key">${["very_good", "good", "caution"].map((level) => `<span>${mark(level)}${LEVEL_NAME[level]}</span>`).join("")}</p>`;

export function yearLines(days) {
  const rows = [0, 1, 2].map((row) => days.slice(row * 122, (row + 1) * 122));
  return `<div aria-hidden="true">${rows.map((row, r) => `<svg class="lines" viewBox="0 0 366 44" preserveAspectRatio="none" style="height:68px">${row.map(({ luckLevel }, i) => line(luckLevel, i * 3, 1.9, r * 40 + i)).join("")}</svg><p class="scale quiet"><span>${day(row[0].date)}</span><span>${day(row.at(-1).date)}</span></p>`).join("")}</div>`;
}

/** 366칸 한 장. 맨 위에 날짜 눈금(1, 10, 20, 30)을 두고 그 자리에 옅은 세로줄을 내린다 */
const TICKS = [1, 10, 20, 30];
const left = (date) => (date - 1) * 10;
export function sheet366(days, today) {
  const months = Map.groupBy(days, ({ date }) => date.slice(0, 7));
  const rule = `<p class="rule"><span></span><span>${TICKS.map((date) => `<b style="--at:${((left(date) + 3.7) / 3.1).toFixed(1)}">${date}</b>`).join("")}</span></p>`;
  return `<div class="sheet366" aria-hidden="true">${rule}${[...months].map(([key, list], row) => `<p><span>${Number(key.slice(5))}월</span><svg class="lines" viewBox="0 0 310 44" preserveAspectRatio="none">${TICKS.map((date) => `<rect class="tick" x="${left(date) + 3.2}" width="1" height="44"/>`).join("")}${list.map(({ date, luckLevel }) => { const x = left(at(date).getUTCDate()); return line(luckLevel, x, 7.5, row * 12, `on-${date} ${date < today ? "past" : ""}`) + `<rect class="hit on-${date}" x="${x - 0.6}" y="0" width="8.7" height="44"/>`; }).join("")}</svg></p>`).join("")}</div>`;
}
/** 고른 날을 글로도 모두 적는다. 달마다 한 줄 */
export function foundDates(dates) {
  const months = Map.groupBy(dates, (date) => date.slice(0, 7));
  return `<div class="found">${[...months].map(([key, list]) => `<p><span>${Number(key.slice(5))}월</span><span>${list.map((date) => `${at(date).getUTCDate()}일`).join(", ")}</span></p>`).join("")}</div>`;
}
export const numbered = (days) => `<div class="days7" aria-hidden="true">${[..."일월화수목금토"].map((name) => `<small>${name}</small>`).join("")}${"<b></b>".repeat(at(days[0].date).getUTCDay())}${days.map(({ date, luckLevel }) => `<span class="d-${luckLevel}">${at(date).getUTCDate()}</span>`).join("")}</div>`;

export function bornFigure({ pillars }) {
  const keys = Object.keys(PLACE), known = keys.filter((key) => pillars[key]);
  const all = known.flatMap((key) => [STEM[pillars[key].stem].slice(2), BRANCH[pillars[key].branch].slice(2)]);
  const five = Object.entries(ELEMENT).map(([key, name]) => [key, name, all.filter((one) => one === key).length]);
  return `<div class="pillars">${keys.map((key) => `<div><span class="pillar-name">${PLACE[key]}</span>${pillars[key] ? chip(STEM[pillars[key].stem]) + chip(BRANCH[pillars[key].branch]) : `<span class="chip none">시간을<br>몰라요</span>`}</div>`).join("")}</div>
    <div class="five">${five.map(([key, name, n]) => `<span class="${key} ${n ? "" : "zero"}" style="--n:${n || 0.6}">${name} ${n}</span>`).join("")}</div>`;
}
export const decadeFigure = ({ startYear, endYear }) => `<div><div class="ten" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<i style="--k:${k}" class="${startYear + k === 2027 ? "now" : startYear + k < 2027 ? "gone" : ""}"></i>`).join("")}</div><p class="ends"><span>${startYear}년</span><span>${endYear}년</span></p></div><p class="small quiet">2027년은 10년 가운데 ${NTH[2027 - startYear]}째 해예요.</p>`;

/** 만남의 그림: 합은 이어진 선, 나머지는 끊긴 선. 뜻을 선 위에 글로 적는다 */
export function meetFigure({ kind, natalPosition }, { pillars }) {
  const [key, part] = natalPosition.split("_"), table = part === "stem" ? STEM : BRANCH, joined = kind.includes("hap");
  return `<div class="pair">${chip(part === "stem" ? STEM.jeong : BRANCH.mi)}<span class="tie">${joined ? "잘 어울림" : "어긋남"}<svg viewBox="0 0 72 24" aria-hidden="true"><path d="${joined ? "M0 12H72" : "M0 12H26M46 12H72M31 2L41 22"}" stroke="currentColor" stroke-width="4" fill="none"/></svg></span>${chip(table[pillars[key][part]])}<p class="name">올해와<br>${PLACE[key]}</p></div>`;
}
const kindName = (topic, kind) => (topic === "rest" ? REST_KIND : KIND)[kind];
const barMark = (kind) => (kind === "busy" ? `<svg class="glyph" viewBox="0 0 8 28" aria-hidden="true"><path d="M0 6h8M0 12h8M0 18h8" stroke="currentColor" stroke-width="3"/></svg>` : mark(FLOW_MARK[kind]));
/** 주제의 열두 달. 바로 아래에 "8월, 잘 풀리는 달"을 붙인다 */
export const topicFigure = ({ topic, notableMonths }, months) => when(notableMonths.length, () => `<div><div class="twelve" aria-hidden="true">${months.map((month, k) => `<span class="${notableMonths.find(({ start }) => start === month.start)?.kind ?? ""}"><i class="bar" style="--k:${k}"></i>${monthOf(month.start)}</span>`).join("")}</div></div><p class="key">${notableMonths.map(({ start, kind }) => `<span>${barMark(kind)}${monthOf(start)}월, ${kindName(topic, kind)}</span>`).join("")}</p>`);
/** 첫 화면의 견본: 열두 달의 흐름 */
export const monthBars = (months) => `<div class="twelve" aria-hidden="true">${months.map((month) => `<span class="${month.flow}"><i class="bar"></i>${monthOf(month.start)}</span>`).join("")}</div><p class="key">${["good", "caution"].map((flow) => `<span>${mark(FLOW_MARK[flow])}${FLOW[flow]}</span>`).join("")}</p>`;
export const notableRow = (topic) => (month) => `<div class="when-row"><p class="tone small">${barMark(month.kind)}${kindName(topic, month.kind)}</p><p class="name">${range(month)}</p>${when(month.text, () => `<p class="rest">${text(month.text)}</p>`)}</div>`;

/** 가까운 날의 막대를 벌린다(앞 시안과 web의 bar-places.ts와 같은 계산) */
const BAR = 3.2, BAR_STEP = 4.2;
function leftOf(group) {
  const width = (group.length - 1) * BAR_STEP + BAR, middle = (group[0] + group.at(-1) + 1) / 2;
  return Math.min(Math.max(middle - width / 2, 0), 366 - width);
}
function barPlaces(indexes) {
  const groups = [];
  indexes.forEach((index) => {
    let group = [index];
    while (groups.length && leftOf(groups.at(-1)) + groups.at(-1).length * BAR_STEP > leftOf(group)) group = [...groups.pop(), ...group];
    groups.push(group);
  });
  return groups.flatMap((group) => group.map((_, i) => +(leftOf(group) + i * BAR_STEP).toFixed(1)));
}
const wholeLines = () => Array.from({ length: 73 }, (_, k) => `<rect class="day" style="--k:${k * 4};--base:100%" x="${k * 5 + 1}" y="26" width="3" height="52" fill="currentColor"/>`).join("");
/** 이름표의 한 해 띠. 등급이 아니라 "그날"이므로 먹색이다 */
export function tagLines(tag, days) {
  const index = new Map(days.map(({ date }, i) => [date, i])), whole = !tag.period && !tag.allDates;
  const places = tag.allDates ? barPlaces(tag.allDates.map((date) => index.get(date))) : [];
  const spoken = (date) => tag.dates.includes(date);
  const bars = whole ? wholeLines() : tag.period
    ? `<rect class="day" style="--k:0;--base:100%" x="${index.get(tag.period.start)}" y="26" width="${index.get(tag.period.end) - index.get(tag.period.start) + 1}" height="52" fill="currentColor"/>`
    : tag.allDates.map((date, k) => `<rect class="day" style="--k:${k};--base:100%" x="${places[k]}" y="${spoken(date) ? 0 : 26}" width="${BAR}" height="${spoken(date) ? 78 : 52}" fill="currentColor"/>`).join("");
  return `<div class="tag-lines" aria-hidden="true"><svg class="lines" viewBox="0 0 366 80" preserveAspectRatio="none" style="height:64px"><rect y="78" width="366" height="2" fill="currentColor"/>${bars}</svg><p class="scale"><span>2월</span><span>5월</span><span>8월</span><span>11월</span><span>2월</span></p></div>`;
}
const howMany = ({ count, allDates }) => (count ? `${count.value}${count.unit === "month" ? "달" : "일"} ${allDates ? "있어요" : "이어져요"}` : "한 해 내내");
/** 비율은 5명 중 1명부터(#2032의 3) */
const rare = ({ rarity }) => when(rarity?.oneIn >= 5, () => `<p class="small">약 ${rarity.oneIn}명 중 1명</p>`);
const TAG_GROUND = ["--violet", "--sun", "--mint", "--night"];
/** 이름표마다 양의 자세. 첫머리와 같은 함수로 골라 같은 이름표에 같은 양이 나온다 */
export const tagPoses = (tags) => posesOf(tags.map(({ kind }) => PROPS.sheep[kind]), PROPS.others);
export const tagHead = (tag, k, pose) => head(`<h3 class="big">${text(tag.title)}</h3><p class="name">${howMany(tag)}</p>${rare(tag)}`, picture({ kind: "chapter", sheep: pose, prop: propOf(tag) }), TAG_GROUND[k % 4]);
export const tagDates = (tag) => (tag.period ? `<p class="chips"><span>${range(tag.period)}</span></p>` : when(tag.dates.length, () => `<p class="chips">${tag.dates.map((date) => `<span>${day(date)}</span>`).join("")}</p>`));

/** 한 해를 한눈에. 고르는 값은 server가 준다(#2034). 시안에서는 흐름에서 앞의 달을 고른다. 없는 줄은 뺀다 */
export function glanceOf(year, today) {
  const left = year.months.filter(({ end }) => end >= today), pick = (flow) => left.find((month) => month.flow === flow);
  return { good: pick("good"), caution: pick("caution") };
}
const GLANCE = { good: ["가장 힘낼 때", "미뤄 둔 일 하나를 이때 밀어 보세요."], caution: ["조심할 때", "약속을 하나 줄이고 일찍 쉬어 가세요."] };
export function glanceRows({ good, caution }) {
  const row = (chapter, words) => `<div>${chapterSheep(chapter)}<div>${words}</div></div>`;
  // 그런 달이 없어도 줄은 남기고, 없다는 것을 글로 말한다(AQ10-S1)
  const month = (chapter, one) => row(chapter, `${flowTone(chapter, GLANCE[chapter][0])}${when(one, () => `<p class="big">${monthOf(one.start)}월<small>${range(one)}</small></p>`)}<p class="name">${one ? GLANCE[chapter][1] : "남은 달에는 따로 꼽을 달이 없어요."}</p>`);
  return `<div class="glance">${month("good", good)}${month("caution", caution)}${row("remember", `<p class="tone small">올해 하나만 기억한다면</p><p class="name">하고 싶은 말은 하루 묵혔다가 해요.</p>`)}</div>`;
}
export const receivedProps = ({ tags, specialDays: { trip, best } }) => [...tags.map(propOf), trip && PROPS.trip, best && PROPS.best].filter(Boolean);
export { PROPS, propOf };
