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
/** 달의 이름. 한눈에가 적은 좋은 달은 good, 나머지 좋은 달은 fair이다(AQ12-R7) */
export const FLOW = { good: "가장 힘이 붙는 달", fair: "힘이 붙는 달", neutral: "무난한 달", caution: "조심할 달" };
export const DIRECTION = { n: "북쪽", e: "동쪽", s: "남쪽", sw: "남서쪽", w: "서쪽" };
export const LEVELS = [["very_good", "아주 잘 풀리는 날", "veryGood"], ["good", "잘 풀리는 날", "good"], ["neutral", "무난한 날", "neutral"], ["caution", "조심할 날", "caution"]];
export const LEVEL_NAME = Object.fromEntries(LEVELS);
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
/** 해가 바뀐 날짜에는 해를 한 번 붙인다: 12월 8일 ~ 2028년 1월 5일, 2028년 1월 6일 ~ 2월 4일 */
/** 달과 날 사이는 줄이 꺾이지 않는다 */
export const range = ({ start, end }) => [start, end].map((iso, i) => `${iso.startsWith("2028") && (!i || !start.startsWith("2028")) ? "2028년 " : ""}${day(iso).replace(" ", "\u00a0")}`).join(" ~ ");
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
export const mark = (level) => `<svg class="glyph" viewBox="0 0 8 44" preserveAspectRatio="none" aria-hidden="true">${line(level, 0, 8)}</svg>`;
/** 달의 흐름도 하루와 같은 그림으로 */
const FLOW_MARK = { good: "very_good", fair: "good", neutral: "neutral", caution: "caution" };
export const flowTone = (flow, words = FLOW[flow]) => `<p class="tone small">${mark(FLOW_MARK[flow])}${words}</p>`;
export const levelTone = (level) => `<p class="tone small">${mark(level)}${LEVEL_NAME[level]}</p>`;
export const levelKey = () => `<p class="key">${["very_good", "good", "caution"].map((level) => `<span>${mark(level)}${LEVEL_NAME[level]}</span>`).join("")}</p>`;

export function yearLines(days) {
  const rows = [0, 1, 2].map((row) => days.slice(row * 122, (row + 1) * 122));
  return `<div aria-hidden="true">${rows.map((row, r) => `<svg class="lines" viewBox="0 0 366 44" preserveAspectRatio="none" style="height:68px">${row.map(({ luckLevel }, i) => line(luckLevel, i * 3, 1.9, r * 40 + i)).join("")}</svg><p class="scale quiet"><span>${day(row[0].date)}</span><span>${day(row.at(-1).date)}</span></p>`).join("")}</div>`;
}

const yearOf = (iso) => at(iso).getUTCFullYear();
/** 달 이름. 해가 바뀐 뒤에는 해를 붙인다 */
export const monthTitle = (iso) => `${yearOf(iso) === 2027 ? "" : `${yearOf(iso)}년 `}${monthOf(iso)}월`;
const monthLabel = (iso) => `${yearOf(iso) === 2027 ? "" : `<small>${yearOf(iso)}년</small>`}${monthOf(iso)}월`;
/** 366칸 한 장. 맨 위에 날짜 눈금(1, 10, 20, 30)을 두고 그 자리에 옅은 세로줄을 내린다 */
const TICKS = [1, 10, 20, 30];
const left = (date) => (date - 1) * 10;
export function sheet366(days, today) {
  const months = Map.groupBy(days, ({ date }) => date.slice(0, 7));
  const rule = `<p class="rule"><span></span><span>${TICKS.map((date) => `<b style="--at:${((left(date) + 3.7) / 3.1).toFixed(1)}">${date}</b>`).join("")}</span></p>`;
  return `<div class="sheet366" aria-hidden="true">${rule}${[...months].map(([key, list], row) => `<p><span>${monthLabel(`${key}-01`)}</span><svg class="lines" viewBox="0 0 310 44" preserveAspectRatio="none">${TICKS.map((date) => `<rect class="tick" x="${left(date) + 3.2}" width="1" height="44"/>`).join("")}${list.map(({ date, luckLevel }) => { const x = left(at(date).getUTCDate()); return line(luckLevel, x, 7.5, row * 12, `on-${date} ${date < today ? "past" : ""}`) + `<rect class="hit on-${date}" x="${x - 0.6}" y="0" width="8.7" height="44"/>`; }).join("")}</svg></p>`).join("")}</div>`;
}
/** 고른 날을 글로도 모두 적는다. 달마다 한 줄 */
export function foundDates(dates) {
  const months = Map.groupBy(dates, (date) => date.slice(0, 7));
  return `<div class="found">${[...months].map(([key, list]) => `<p><span>${monthLabel(`${key}-01`)}</span><span>${list.map((date) => `${at(date).getUTCDate()}일`).join(", ")}</span></p>`).join("")}</div>`;
}
export const cell = (level) => `<i class="cell cell-${level}"></i>`;
/** 날짜 달력의 칸 설명 */
export const cellKey = () => `<p class="key small">${["very_good", "good", "caution"].map((level) => `<span>${cell(level)}${LEVEL_NAME[level]}</span>`).join("")}</p>`;
/** from보다 앞의 날은 숫자만 둔다(파일) */
export const numbered = (days, from = "") => `<div class="days7" aria-hidden="true">${[..."일월화수목금토"].map((name) => `<small>${name}</small>`).join("")}${"<b></b>".repeat(at(days[0].date).getUTCDay())}${days.map(({ date, luckLevel }) => `<span class="d-${luckLevel}${date < from ? " gone" : ""}">${at(date).getUTCDate()}</span>`).join("")}</div>`;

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
export const topicFigure = ({ topic, notableMonths }, months) => when(notableMonths.length, () => `<div><div class="twelve" aria-hidden="true">${months.map((month, k) => `<span class="${notableMonths.find(({ start }) => start === month.start)?.kind ?? ""}"><i class="bar" style="--k:${k}"></i>${monthOf(month.start)}</span>`).join("")}</div></div>`);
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
/** 이름표의 한 해 띠. 등급이 아니라 "그날"이므로 먹색이고 높이가 모두 같다 */
export function tagLines(tag, days) {
  const index = new Map(days.map(({ date }, i) => [date, i])), whole = !tag.period && !tag.allDates;
  const places = tag.allDates ? barPlaces(tag.allDates.map((date) => index.get(date))) : [];
  const block = ({ start, end }) => `<rect class="day" style="--k:${index.get(start)};--base:100%" x="${index.get(start)}" y="26" width="${index.get(end) - index.get(start) + 1}" height="52" fill="currentColor"/>`;
  const bars = whole ? wholeLines() : tag.period ? (tag.allPeriods ?? [tag.period]).map(block).join("")
    : tag.allDates.map((date, k) => `<rect class="day" style="--k:${k};--base:100%" x="${places[k]}" y="26" width="${BAR}" height="52" fill="currentColor"/>`).join("");
  return `<div class="tag-lines" aria-hidden="true"><svg class="lines" viewBox="0 26 366 54" preserveAspectRatio="none" style="height:44px"><rect y="78" width="366" height="2" fill="currentColor"/>${bars}</svg><p class="scale"><span>2월</span><span>5월</span><span>8월</span><span>11월</span><span>2월</span></p></div>`;
}
const howMany = ({ count, allDates, allPeriods }) => (allPeriods?.length > 1 ? `${count.value}일 이어지는 때가 ${allPeriods.length}번 있어요` : count ? `${count.value}${count.unit === "month" ? "달" : "일"} ${allDates ? "있어요" : "이어져요"}` : "한 해 내내");
/** 비율은 5명 중 1명부터(#2032의 3) */
const rare = ({ rarity }) => when(rarity?.oneIn >= 5, () => `<p class="small">약 ${rarity.oneIn}명 중 1명</p>`);
const TAG_GROUND = ["--violet", "--sun", "--mint", "--night"];
/** 이름표마다 양의 자세. 첫머리와 같은 함수로 골라 같은 이름표에 같은 양이 나온다 */
export const tagPoses = (tags) => posesOf(tags.map(({ kind }) => PROPS.sheep[kind]), PROPS.others);
export const tagHead = (tag, k, pose) => head(`<h3 class="big">${text(tag.title)}</h3><p class="name">${howMany(tag)}</p>${rare(tag)}`, picture({ kind: "chapter", sheep: pose, prop: propOf(tag) }), TAG_GROUND[k % 4]);
/** 다섯까지는 모두, 여섯부터는 server가 고른 것과 고른 까닭 */
const WRITTEN_ALL = 5;
export const written = ({ period, allPeriods = [], dates, allDates = [] }) => (period
  ? { texts: (allPeriods.length <= WRITTEN_ALL && allPeriods.length ? allPeriods : [period]).map(range), all: allPeriods.length <= WRITTEN_ALL }
  : { texts: (allDates.length <= WRITTEN_ALL && allDates.length ? allDates : dates).map(day), all: allDates.length <= WRITTEN_ALL });
const PICKED = { days: "앞에서 말한 날과 겹치지 않는 날 가운데, 달력의 등급이 높은 날부터 골랐어요.", periods: "길이가 같은 때가 여럿이라 가장 먼저 오는 때를 적었어요." };
/** 같은 까닭은 처음 나오는 이름표에만 적는다. reason이 false면 뺀다 */
export const pickedBy = (tag) => (written(tag).all ? null : tag.period ? "periods" : "days");
export function tagDates(tag, reason = true) {
  const { texts, all } = written(tag);
  return when(texts.length, () => `<p class="chips">${texts.map((one) => `<span>${one}</span>`).join("")}</p>${when(!all && reason, () => `<p class="small quiet">${PICKED[pickedBy(tag)]}</p>`)}`);
}

/** 한 해를 한눈에. 고르는 값은 server가 준다(#2068). 시안에서는 흐름에서 고른다: 이어진 달을 한 덩이로 묶어 셋까지 */
function spansOf(months, flow, year) {
  const spans = [];
  months.forEach((month, i) => {
    if (month.flow !== flow) return;
    if (months[i - 1]?.flow === flow && year.indexOf(months[i - 1]) === year.indexOf(month) - 1) spans.at(-1).push(month);
    else spans.push([month]);
  });
  return spans.slice(0, 3);
}
export function glanceOf(year, today) {
  const { good, caution, remember } = year.glance, { months } = year;
  const within = ({ start, end }) => months.filter((month) => start <= month.start && month.end <= end);
  // 비슷한 달도 가장 좋은 달과 같은 크기로 날짜 순서대로 놓는다. 글은 달마다 server의 것이다
  const picked = query.has("nogood") || !good.start ? [] : [good, ...(query.has("one") ? [] : (good.similar?.months ?? []))].sort((a, b) => a.start.localeCompare(b.start));
  const cautions = caution.start ? (caution.periods ?? [caution]).flatMap(within) : [];
  return {
    months: picked.flatMap((one) => within(one).map((month) => ({ ...month, text: one.text }))),
    good: picked.length ? (good.periods ?? [good]).map(within) : [],
    caution: caution.start ? (caution.periods ?? [caution]).map(within) : [],
    goodLabel: "가장 힘이 붙는 때",
    // 조심은 한 단계뿐이라, 하나이거나 적지 않은 달이 더 있을 때만 "가장"이다(AQ12-R6)
    cautionLabel: cautions.length === 1 || restOf(cautions, "caution", year, today).length ? "가장 조심할 때" : "조심할 때",
    restGood: restOf(picked, "good", year, today), restCaution: cautions.length ? restOf(cautions, "caution", year, today) : [],
    similarText: good.similar?.text,
    // 떨어진 기간이 둘이면 기간마다 글이 있다(AQ13-R2). 기간 안의 가장 조심할 달이 그 기간의 글을 가진다
    careText: caution.similar?.text, cares: [caution, ...(caution.similar?.months ?? [])], goodText: good.text, cautionText: caution.text, rememberText: remember,
    pastBest: months.filter(({ end, flow }) => end < today && flow === "good").at(-1),
    bestDay: year.calendar.days.filter(({ date, luckLevel }) => date >= today && luckLevel === "very_good").at(0),
  };
}
/** "8월", 이어지면 "8월 ~ 10월" */
export const spanName = (months) => [...new Set([months[0], months.at(-1)])].map(({ start }) => monthTitle(start)).join(" ~ ");
const spanRange = (months) => range({ start: months[0].start, end: months.at(-1).end });
/** 아직 지나지 않은 달 가운데 한눈에가 적지 않은 것. 띠에도 칠하고 이름과 함께 한 줄로 적는다(AQ12-R7) */
const restOf = (shown, flow, { months }, today) => months.filter((month) => month.flow === flow && month.end >= today && !shown.some(({ start }) => start === month.start));
/** only는 파일을 두 쪽으로 나눌 때 그릴 줄 */
export function glanceRows({ careText, cares, months, caution, goodLabel, cautionLabel, restGood, restCaution, similarText, goodText, cautionText, rememberText, pastBest, bestDay }, only = ["good", "caution", "remember"], tone = flowTone) {
  const row = (chapter, words) => `<div>${chapterSheep(chapter)}<div>${words}</div></div>`;
  const big = (months) => `<p class="big">${spanName(months)}<small>${spanRange(months)}</small></p>`;
  const more = (flow, list) => when(list.length, () => `<div class="glance-more">${tone(flow, `${FLOW[flow]} <span>${list.map(({ start }) => monthTitle(start)).join(", ")}</span>`)}</div>`);
  const careOf = (period) => cares.find(({ start }) => period.some((month) => month.start === start));
  const careRow = careText
    ? `<p class="small">${text(careText)}</p>${caution.map((period) => `${big(period)}<p class="name">${text(careOf(period).text)}</p>`).join("")}`
    : `${caution.map(big).join("")}<p class="name">${text(cautionText)}</p>`;
  const goodRow = months.length
    ? `${tone("good", goodLabel)}${when(months.length > 1, () => `<p class="small">${text(similarText)}</p>`)}${months.map((month) => `${big([month])}<p class="name">${text(month.text)}</p>`).join("")}${more("fair", restGood)}`
    // 남은 달에 좋은 달이 없으면 남은 날 가운데 가장 좋은 날을 크게 둔다(AQ11-R1)
    : `${tone("good", "남은 날 가운데 가장 좋은 날")}<p class="big">${day(bestDay.date)}<small>${weekday(bestDay.date)}</small></p>${when(pastBest, () => `<p class="small quiet">힘이 붙었던 때 ${monthTitle(pastBest.start)}, ${range(pastBest)}</p>`)}<p class="name">${text(goodText)}</p>`;
  const rows = {
    good: () => row("good", goodRow),
    caution: () => row("caution", `${tone("caution", cautionLabel)}${careRow}${more("caution", restCaution)}`),
    remember: () => row("remember", `<p class="tone small">올해 하나만 기억한다면</p><p class="name">${text(rememberText)}</p>`),
  };
  return `<div class="glance">${only.map((name) => rows[name]()).join("")}</div>`;
}
export const receivedProps = ({ tags, specialDays: { trip, best, promise } }) => [...tags.map(propOf), promise && PROPS.promise, trip && PROPS.trip, best && PROPS.best].filter(Boolean);
export { PROPS, propOf };
