// 본문과 파일이 함께 쓰는 그림과 글. 새 글은 자리를 보려는 가안이고 문구는 writing이 정한다.
const query = new URLSearchParams(location.search);
const STEM = { gap: "甲갑wood", eul: "乙을wood", byeong: "丙병fire", jeong: "丁정fire", mu: "戊무earth", gi: "己기earth", gyeong: "庚경metal", sin: "辛신metal", im: "壬임water", gye: "癸계water" };
const BRANCH = { ja: "子자water", chuk: "丑축earth", in: "寅인wood", myo: "卯묘wood", jin: "辰진earth", sa: "巳사fire", o: "午오fire", mi: "未미earth", shin: "申신metal", yu: "酉유metal", sul: "戌술earth", hae: "亥해water" };
const ELEMENT = { wood: "목", fire: "화", earth: "토", metal: "금", water: "수" };
const PLACE = { hour: "태어난 시간", day: "태어난 날", month: "태어난 달", year: "태어난 해" };
const TOPIC = { work: ["일", "--blue"], money: ["돈", "--sun"], people: ["관계", "--hot"], rest: ["몸과 마음", "--mint"] };
const KIND = { good: "잘 풀리는 달", busy: "챙길 것이 많은 달", caution: "조심할 달" };
const REST_KIND = { good: "몸이 가벼운 달", busy: "머리가 바쁜 달", caution: "몸을 아끼면 좋은 달" };
const FLOW = { good: "힘이 붙는 달", neutral: "무난한 달", caution: "힘을 아낄 달" };
const DIRECTION = { n: "북쪽", ne: "북동쪽", e: "동쪽", se: "남동쪽", s: "남쪽", sw: "남서쪽", w: "서쪽", nw: "북서쪽" };
const LEVELS = [["very_good", "아주 잘 풀리는 날", "veryGood"], ["good", "잘 풀리는 날", "good"], ["neutral", "무난한 날", "neutral"], ["caution", "조심할 날", "caution"]];
const NTH = ["첫", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];

const when = (condition, markup) => (condition ? markup() : "");
const text = (rendered) => rendered.segments.map((segment) => segment.text).join("");
/** 첫 문장은 굵게, 나머지는 풀이로. 실제로는 server의 leadCount가 나눈다. */
function told(rendered) {
  const words = text(rendered), end = words.search(/[.?!] /);
  return end < 0 ? [`<p class="first">${words}</p>`] : [`<p class="first">${words.slice(0, end + 1)}</p>`, `<p class="rest">${words.slice(end + 2)}</p>`];
}
const both = (rendered) => `<div>${told(rendered).join("")}</div>`;
const at = (iso) => new Date(`${iso}T00:00:00Z`);
const monthOf = (iso) => at(iso).getUTCMonth() + 1;
const day = (iso) => `${monthOf(iso)}월 ${at(iso).getUTCDate()}일`;
const weekday = (iso) => `${"일월화수목금토"[at(iso).getUTCDay()]}요일`;
const range = ({ start, end }) => `${day(start)} ~ ${day(end)}`;
const count = (n) => n.toLocaleString("ko");
const crowd = ({ oneIn, under }) => (under ? `${count(oneIn)}명 중 1명도 안 돼요` : `약 ${count(oneIn)}명 중 1명`);
const chip = (code) => `<span class="chip ${code.slice(2)}"><b lang="ko-Hani">${code[0]}</b>${code[1]}</span>`;
const band = (color, content, ink = ["--sun", "--mint", "--hot"].includes(color)) => `<div class="band ${ink ? "on-ink" : ""}" style="--ground:var(${color})">${content}</div>`;

/** 등급마다 선의 [위 끝, 높이]. 기준선은 28이고 전체 높이는 44 */
const LINE = { very_good: [2, 26], good: [14, 14], neutral: [26, 2], caution: [28, 14] };
const line = (level, x, width, k = 0, extra = "") => `<rect class="day ${level} ${extra}" x="${x}" y="${LINE[level][0]}" width="${width}" height="${LINE[level][1]}" style="--k:${k};--base:${level === "caution" ? "0%" : "100%"}"/>`;
const mark = (level) => `<svg viewBox="0 0 8 44" preserveAspectRatio="none" aria-hidden="true">${line(level, 0, 8)}</svg>`;

/** 표지: 한 해 전체를 세 줄로 잇는다 */
function coverLines(days) {
  const rows = [0, 1, 2].map((row) => days.slice(row * 122, (row + 1) * 122));
  return `<div class="night" aria-hidden="true">${rows.map((row, r) => `<svg class="lines" viewBox="0 0 366 44" preserveAspectRatio="none" style="height:84px">${row.map(({ luckLevel }, i) => line(luckLevel, i * 3, 1.9, r * 40 + i)).join("")}</svg>`).join("")}</div>`;
}

/** 366칸 한 장. 달마다 한 줄이고 날짜의 자리는 서른한 칸에 맞춘다 */
function sheet366(days) {
  const months = Map.groupBy(days, ({ date }) => date.slice(0, 7));
  return `<div class="sheet366" aria-hidden="true">${[...months].map(([key, list], row) => `<p><span>${Number(key.slice(5))}월</span><svg class="lines" viewBox="0 0 310 44" preserveAspectRatio="none">${list.map(({ date, luckLevel }) => line(luckLevel, (at(date).getUTCDate() - 1) * 10, 7.5, row * 12, `on-${date}`)).join("")}</svg></p>`).join("")}</div>`;
}

const numbered = (days) => `<div class="days7" aria-hidden="true">${[..."일월화수목금토"].map((name) => `<small>${name}</small>`).join("")}${"<b></b>".repeat(at(days[0].date).getUTCDay())}${days.map(({ date, luckLevel }) => `<span class="d-${luckLevel}">${at(date).getUTCDate()}</span>`).join("")}</div>`;

function bornFigure({ pillars }) {
  const keys = Object.keys(PLACE), known = keys.filter((key) => pillars[key]);
  const all = known.flatMap((key) => [STEM[pillars[key].stem].slice(2), BRANCH[pillars[key].branch].slice(2)]);
  const five = Object.entries(ELEMENT).map(([key, name]) => [key, name, all.filter((one) => one === key).length]).filter(([, , n]) => n);
  return `<div class="pillars">${keys.map((key) => `<div><span class="pillar-name">${PLACE[key]}</span>${pillars[key] ? chip(STEM[pillars[key].stem]) + chip(BRANCH[pillars[key].branch]) : `<span class="chip none">시간을<br>몰라요</span>`}</div>`).join("")}</div>
    <div class="five">${five.map(([key, name, n]) => `<span class="${key}" style="--n:${n}">${name} ${n}</span>`).join("")}</div>`;
}
const decadeFigure = ({ startYear, endYear }) => `<div><div class="ten" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => `<i style="--k:${k}" class="${startYear + k === 2027 ? "now" : startYear + k < 2027 ? "gone" : ""}"></i>`).join("")}</div><p class="ends"><span>${startYear}년</span><span>${endYear}년</span></p></div><p class="small quiet">2027년은 10년 가운데 ${NTH[2027 - startYear]}째 해예요.</p>`;

/** 만남의 그림: 합은 이어진 선, 나머지는 끊긴 선 */
function meetFigure({ kind, natalPosition }, { pillars }) {
  const [key, part] = natalPosition.split("_"), table = part === "stem" ? STEM : BRANCH, joined = kind.includes("hap");
  return `<div class="pair">${chip(part === "stem" ? STEM.jeong : BRANCH.mi)}<svg viewBox="0 0 72 40" aria-hidden="true"><path d="${joined ? "M0 20H72" : "M0 20H26M46 20H72M30 4L42 36"}" stroke="currentColor" stroke-width="4" fill="none"/></svg>${chip(table[pillars[key][part]])}<p class="name">올해와<br>${PLACE[key]}</p></div>`;
}
const topicFigure = (notable, months) => when(notable.length, () => `<div class="twelve" aria-hidden="true">${months.map((month, k) => `<span class="${notable.find(({ start }) => start === month.start)?.kind ?? ""}"><i style="--k:${k}"></i>${monthOf(month.start)}</span>`).join("")}</div>`);
const notableRow = (topic) => (month) => `<div class="when-row"><p class="small quiet">${(topic === "rest" ? REST_KIND : KIND)[month.kind]}</p><p class="name">${range(month)}</p>${when(month.text, () => `<p class="rest">${text(month.text)}</p>`)}</div>`;

/** 한 해 내내인 이름표: 닷새에 선 하나씩 한 해를 빈틈없이 채우고, 높이는 열두 번 오르내린다 */
const wholeLines = () => Array.from({ length: 73 }, (_, k) => { const height = 46 + 30 * Math.sin((k / 73) * 24 * Math.PI - Math.PI / 2); return `<rect class="day" style="--k:${k * 4};--base:100%" x="${k * 5 + .5}" y="${(78 - height).toFixed(1)}" width="3" height="${height.toFixed(1)}" fill="currentColor"/>`; }).join("");

const BAR = 3.2, BAR_STEP = 4.2;
/** 무리의 왼쪽 끝. 무리의 가운데를 제자리에 두고, 한 해의 양 끝을 넘으면 안으로 민다 */
function leftOf(group) {
  const width = (group.length - 1) * BAR_STEP + BAR, middle = (group[0] + group.at(-1) + 1) / 2;
  return Math.min(Math.max(middle - width / 2, 0), 366 - width);
}
/** 벌린 막대가 부딪히는 날들을 한 무리로 묶어 한 칸 틈으로 나란히 세운다(web의 bar-places.ts와 같은 계산) */
function barPlaces(indexes) {
  const groups = [];
  indexes.forEach((at) => {
    let group = [at];
    while (groups.length && leftOf(groups.at(-1)) + groups.at(-1).length * BAR_STEP > leftOf(group)) group = [...groups.pop(), ...group];
    groups.push(group);
  });
  return groups.flatMap((group) => group.map((_, i) => +(leftOf(group) + i * BAR_STEP).toFixed(1)));
}

/** 이름표의 한 해 띠. 드는 날이 켜지고, 이어지는 기간은 한 덩이다 */
function tagLines(tag, days) {
  const index = new Map(days.map(({ date }, i) => [date, i]));
  const lit = tag.whole ? [] : tag.period ? days.map(({ date }) => date).filter((date) => tag.period.start <= date && date <= tag.period.end) : tag.allDates;
  const places = barPlaces(lit.map((date) => index.get(date)));
  return `<div aria-hidden="true"><svg class="lines" viewBox="0 0 366 80" preserveAspectRatio="none" style="height:80px"><rect y="78" width="366" height="2" fill="currentColor"/>${tag.whole ? wholeLines() : tag.period ? `<rect class="day" style="--k:0;--base:100%" x="${index.get(lit[0])}" y="26" width="${lit.length}" height="52" fill="currentColor"/>` : lit.map((date, k) => `<rect class="day" style="--k:${k};--base:100%" x="${places[k]}" y="${tag.dates.includes(date) ? 0 : 26}" width="${BAR}" height="${tag.dates.includes(date) ? 78 : 52}" fill="currentColor"/>`).join("")}</svg><p class="scale"><span>2월</span><span>5월</span><span>8월</span><span>11월</span><span>2월</span></p></div>`;
}
const howMany = (tag) => (tag.whole ? "한 해 내내" : tag.unit === "month" ? `${tag.count}달 이어져요` : tag.period ? `${tag.count}일 이어져요` : `${tag.count}일 있어요`);
const TAG_COLOR = ["--violet", "--mint", "--sun", "--blue"];
const tagBand = (tag, k, days) => band(TAG_COLOR[k % 4], `<h3 class="big">${tag.name}</h3><p class="facts"><span>${howMany(tag)}</span>${when(tag.oneIn, () => `<span>약 ${tag.oneIn}명 중 1명</span>`)}</p>${tagLines(tag, days)}${when(tag.dates.length, () => `<p class="dates3">${tag.dates.map((date) => `<span>${day(date)}</span>`).join("")}</p>`)}${when(tag.period, () => `<p class="dates3">${range(tag.period)}</p>`)}`);

/** 시안용 가상 이름표(계약 1.21.0 제안의 모양에 이름만 얹음). 날짜는 견본의 잘 풀리는 날에서 고르게 뽑는다 */
function sampleTags(days) {
  const good = days.filter(({ luckLevel }) => luckLevel.endsWith("good")).map(({ date }) => date);
  const spread = (n, from) => Array.from({ length: n }, (_, k) => good[Math.floor(((k + from) / n) * good.length)]);
  const dated = (name, n, oneIn, from) => { const allDates = spread(n, from); return { name, count: n, unit: "day", oneIn, allDates, dates: [allDates[1], allDates[Math.floor(n / 2)], allDates[n - 2]] }; };
  const pairs = [6, 66, 126, 186, 246, 306].flatMap((at) => [days[at].date, days[at + 1].date]); // 이틀씩 이어지는 이름표(server 견본과 같은 모양)
  return [dated("떠나면 풀리는 날", 28, 14, .3), { name: "인정받는 날", count: 12, unit: "day", oneIn: 12, allDates: pairs, dates: [pairs[1], pairs[5], pairs[11]] }, { name: "마음 놓고 벌여도 되는 기간", count: 32, unit: "day", oneIn: 9, dates: [], period: { start: "2027-09-02", end: "2027-10-03" } }, { name: "한 해 내내 도와줄 사람이 있는 해", whole: true, oneIn: 3, dates: [] }].slice(0, Number(query.get("tags") ?? 4));
}
const DISCLAIMER = "재미와 참고로 읽는 풀이예요. 건강, 돈, 법에 관한 결정은 전문가와 상의해 주세요.";
const PERIOD = "2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요.";
