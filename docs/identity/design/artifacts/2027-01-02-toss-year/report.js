// 본문(?screen 없음)과 내려받는 파일(?screen=file)의 새 차례와 기간 그림(AQ12). ?who=me|mom|earth|july|november|no-good-left, ?tags=0~4, ?month=0~11, ?today=2027-07-01, ?level=very_good|good|caution(날짜로 볼 등급), ?open=2027-04(특별한 날을 달로 보기)
import { cell, monthTitle, DIRECTION, FLOW, LEVELS, PROPS, TOPIC, at, bornFigure, both, chapterSheep, crowd, day, glanceOf, glanceRows, head, LEVEL_NAME, meetFigure, monthOf, numbered, picture, propOf, query, range, receivedProps, text, told, when } from "../2026-12-30-toss-body/parts.js";
import { specialOf } from "../2027-01-02-toss-days/special.js";
import { decadeCells, flowSign, glanceRow, gradeBoard, monthFlow, monthTone, monthDays, notable, toneKey, topicRow } from "./figures.js";

const DISCLAIMER = "재미와 참고로 읽는 풀이예요. 건강, 돈, 법에 관한 결정은 전문가와 상의해 주세요.";
const PERIOD = "2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요.";
const LETTER = ["올해 하늘의 글자, 정", "올해 땅의 글자, 미"];
const today = query.get("today") ?? "2027-01-02";
/** 특별한 날이 하나라도 있는가. 없으면 장과 항목 띠의 칸, 달력의 버튼 줄을 뺀다 */
const hasSpecial = ({ specialDays: { best, trip, promise }, tags }) => Boolean(best || trip || promise || tags.length);
/** 주제에서 꼽은 달과 열두 달의 흐름이 다른가. 다를 때만 알린다 */
const topicsDiffer = ({ topics, months }) => topics.some(({ notableMonths }) => notableMonths.some(({ kind, start }) => months.find((month) => month.start === start)?.flow !== kind));
/** 시간 모름(?notime), server의 새 견본(날이 모두 같은 두 이름, 떨어진 조심할 때마다 글)이 오기 전의 흉내 */
function imitate(year) {
  const words = (one) => ({ segments: [{ text: one }] });
  if (query.has("notime")) delete year.natal.pillars.hour;
  if (query.has("same")) year.tags[1].allDates = year.tags[0].allDates;
  const { caution } = year.glance, other = caution.periods?.find(({ start, end }) => caution.start < start || end < caution.start);
  if (query.has("cares") && other) caution.similar = { text: words("조심할 때가 두 번이에요."), months: [{ ...year.months.find(({ start }) => start === other.start), text: words("할 일이 겹치기 쉬워요. 급한 것부터 하나씩 끝내 보세요.") }] };
}
const MONTH_BASIS = "일은 일대로, 돈은 돈대로 눈여겨볼 달을 따로 골랐어요. 그래서 한 해 전체의 힘이 붙는 달, 조심할 달과 다를 수 있어요.";
/** 글자판과, 평소 아는 띠와 다를 수 있는 사람에게만 오는 글(natal.yearNote). 견본에는 아직 없어 ?yearnote로 본다 */
const YEAR_NOTE = "사주에서는 1월 1일이나 설날이 아니라, 2월 4일쯤인 입춘에 해가 바뀌어요. 그래서 태어난 해를 2001년으로 보고 그해의 글자를 써요. 평소 아는 띠와 다를 수 있어요.";
const born = (natal) => {
  const note = natal.yearNote ? text(natal.yearNote) : query.has("yearnote") ? YEAR_NOTE : "";
  return bornFigure(natal) + when(note, () => `<p class="small">${note}</p>`);
};
/** 주제의 달이 한 해의 흐름과 다른 까닭. 다르게 보이기 전에 주제의 첫머리에서 말한다(AQ13-R3) */
const topicsNote = (year) => when(topicsDiffer(year), () => `<p class="rest topics-note">${MONTH_BASIS}</p>`);
/** 등급의 이름 앞에 날짜 달력과 같은 칸을 둔다. 무난한 날은 칸에 표시가 없어 이름만 적는다 */
const levelSign = (level) => `<p class="key small"><span>${when(level !== "neutral", () => cell(level))}${LEVEL_NAME[level]}</span></p>`;
const AI = "양과 스티커 그림은 생성형 AI로 그렸어요. 풀이 글도 AI로 써서 다듬은 것을 사주 계산에 맞춰 골랐어요.";
const CAUTION = "조심할 날은 몇 주 이어지는 조심할 때와 달리 하루씩 따로 있어요. 나쁜 일이 생기는 날은 아니니, 큰 결정만 미뤄 보세요.";
const LEVEL_SHORT = { very_good: "아주 잘 풀림", good: "잘 풀림", caution: "조심" };
const COUNT_NAME = { very_good: "아주 잘 풀림", good: "잘 풀림", neutral: "무난", caution: "조심" };
/** 이보다 적게 남으면 고르지 않고 모두 펼친다 */
const PICK_FROM = 4;
/** 남은 날이 있는 등급만 단추를 둔다. 무난한 날은 단추가 없다(AQ12-WB1) */
const gradesLeft = (counts) => LEVELS.filter(([level, , key]) => level !== "neutral" && counts[key]);
const title = (words) => `<h2 class="big">${words}</h2>`;

const themeHead = (theme) => head(`<p class="name">2027년 정미년</p><h2 class="big">${text(theme.title)}</h2>`, chapterSheep("theme", "balloons"));
const topicHead = ({ topic }) => head(`<h3 class="big">${TOPIC[topic][0]}</h3>`, chapterSheep(topic), TOPIC[topic][1]);
/** 한 해의 글 뒤에 놓는 달의 묶음. 막대는 첫 달의 글과 한 덩이다 */
const topicMonths = (one, months) => one.notableMonths.map((month, i) => `<div class="topic-months">${i ? "" : topicRow(one, months)}${notable(one.topic, month)}</div>`);
const rarityHead = (rarity) => head(`<h2 class="name">같은 2027년을 만나는 사람</h2><p class="big">${crowd(rarity)}</p>`, chapterSheep("wow"));
const front = (name, year) => `<header class="film front-page">${picture({ kind: "share", props: receivedProps(year) })}<h1 class="name">${name}의 2027년</h1><p class="big">${text(year.theme.title)}</p></header>`;
const sameDay = (sameName, days) => `<div class="when-row"><p class="name">${day(sameName.date)}, 정미가 세 번 겹친 날</p>${levelSign(days.find(({ date }) => date === sameName.date).luckLevel)}<p class="rest">${text(sameName.text)}</p></div>`;

function monthPicker({ months }, glance) {
  const one = (month) => `<button class="${monthTone(month, glance, today)}" data-month="${months.indexOf(month)}" aria-label="${range(month)}, ${FLOW[monthFlow(month, glance)]}">${when(monthOf(month.start) === 1, () => "<small>2028년</small>")}${monthOf(month.start)}월<small>${at(month.start).getUTCDate()}일부터</small></button>`;
  const ahead = months.filter((month) => !isGone(month)), gone = months.filter(isGone);
  return { ahead, gone, picker: `<div class="pick months12" role="group" aria-label="달 고르기">${ahead.map(one).join("")}</div>`, goneRow: `<div class="pick gone" role="group" aria-label="지나온 달">${gone.map(one).join("")}</div>` };
}
/** 늦게 산 사람에게 남은 달을 묶어 말하는 머리글(server의 값) */
const AHEAD = "<p class=\"first\">남은 달은 이미 꺼낸 말의 답을 듣는 때예요.</p><p class=\"rest\">새 일을 벌이기보다 여름에 시작한 일 하나를 골라 마무리해 보세요.</p>";
const PAST_CLOSING = "<p class=\"first\">2월과 11월에 사람을 얻고 7월에 많이 썼던 앞이었어요.</p><p class=\"rest\">그때 가까워진 사람이 남은 달의 도움이에요. 많이 쓴 달의 버릇 하나만 고쳐도 끝이 가벼워져요.</p>";

function screenReport({ name, number, newYear: year }) {
  const { days, counts } = year.calendar, { sameName } = year.specialDays, special = specialOf(year, { today }), glance = glanceOf(year, today);
  const { ahead, gone, picker, goneRow } = monthPicker(year, glance);
  const section = (id, content) => `<section ${id ? `id="${id}"` : ""} class="see">${content}</section>`;
  const body = (...parts) => `<div class="text">${parts.join("")}</div>`;
  const strip = [["glance", "한눈에"], ["special", "특별한 날"], ["born", "한 해"], ["topics", "주제"], ["months", "열두 달"], ["calendar", "잘 풀리는 날"]].filter(([id]) => (id !== "glance" || !query.has("old")) && (id !== "special" || hasSpecial(year)));
  return `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div><main class="report">${front(name, year)}
    <nav class="strip" data-scroll aria-label="항목">${strip.map(([id, label], i) => `<a href="#${id}" ${i ? "" : 'aria-current="true"'}>${label}</a>`).join("")}</nav>
    ${section("glance", body(title("한 해를 한눈에"), `<div>${told(year.headline)}</div>`, glanceRow(glanceOf(year, today), year.months, today), glanceRows(glanceOf(year, today), undefined, flowSign), `<p class="small quiet">${PERIOD}</p>`, `<div class="turn"><button>첫 장면 다시 보기</button><button>내려받기와 공유</button></div>`))}
    ${when(hasSpecial(year), () => `<div id="special">${special.together()}</div>`)}
    ${section("born", head(title("타고난 사주"), chapterSheep("born")) + body(born(year.natal), ...year.natal.paragraphs.map(both)))}
    ${section("", head(title("지금 지나는 10년"), chapterSheep("decade")) + body(when(year.daeun.period, () => decadeCells(year.daeun.period)), ...year.daeun.paragraphs.map(both)))}
    ${section("", themeHead(year.theme) + body(...year.theme.paragraphs.map((p, i) => `<div>${when(LETTER[i], () => `<p class="small quiet">${LETTER[i]}</p>`)}${told(p)}</div>`), ...year.theme.meetings.map((one) => meetFigure(one, year.natal) + both(one.text))))}
    <div id="topics">${when(topicsDiffer(year), () => body(topicsNote(year)))}${year.topics.map((one) => section("", topicHead(one) + body(...one.paragraphs.map(both), topicMonths(one, year.months).join("")))).join("")}</div>
    ${section("months", head(`${title("열두 달")}${when(ahead.length >= PICK_FROM, () => `<p class="small">달을 누르면 그달 이야기가 나와요.</p>`)}`, chapterSheep("months")) + body(when(gone.length >= 3, () => `<div>${AHEAD}</div>`), when(ahead.length >= PICK_FROM, () => picker), toneKey()) + `${ahead.length < PICK_FROM ? ahead.map((month, i) => `<div class="text">${monthRead(year, month, !i)}</div>`).join("") : `<div class="text" id="month" aria-live="polite"></div>`}${when(gone.length, () => `<div class="text past-months"><h3 class="name">지나온 달</h3>${goneRow}<div id="past-month" aria-live="polite"></div>${when(gone.length >= 3, () => `<div>${PAST_CLOSING}</div>`)}</div>`)}`)}
    ${section("calendar", head(title("잘 풀리는 날, 조심할 날"), chapterSheep("calendar")) + body(both(year.calendar.text), when(gradesLeft(counts).length, () => `<div class="views three">${gradesLeft(counts).map(([level, , key]) => `<button data-level="${level}"><span>${cell(level)}${LEVEL_SHORT[level]}</span><small>${counts[key]}일</small></button>`).join("")}</div><div id="grade" aria-live="polite"></div>`), when(sameName, () => sameDay(sameName, days))))}
    ${when(hasSpecial(year), () => `<div id="readings">${section("", body(title("특별한 날 풀이")))}${special.kinds.map((kind) => special.item(kind)).join("")}</div>`)}
    ${when(year.rarity, () => section("", rarityHead(year.rarity) + body(`<p class="rest">${text(year.rarity.text)}</p>`)))}
    ${section("", head(title("이 해를 보내며"), chapterSheep("end")) + body(both(year.wrap), `<p class="small quiet">${DISCLAIMER}</p><p class="small quiet">${AI}</p>`, `<button class="btn fill">내려받기와 공유</button>`, `<div><p class="small quiet">리포트 번호</p><p class="number">${number}</p><p class="small quiet">2029년 2월 4일까지 보관해요.</p><button class="text-btn">이 리포트 지우기</button></div>`))}</main>`;
}

/** 남은 달 하나: 흐름, 기간, 소품, 풀이, 만남, 날짜 달력 */
function monthRead(year, month, withKey = true) {
  const days = year.calendar.days.filter(({ date }) => month.start <= date && date <= month.end), special = specialOf(year, { today });
  return `<div class="month-head"><div>${flowSign(monthTone(month, glanceOf(year, today), today))}<h3 class="big">${range(month)}</h3></div>${picture({ kind: "alone", prop: monthProp(month) })}</div>${both(month.text)}${when(month.meeting, () => `<p class="small quiet">${text(month.meeting.text)}</p>`)}${monthDays(days, special.propsOn)}${when(withKey, toneKey)}${special.daysList(month)}`;
}
/** 지나온 달 하나: 기간과 돌아보는 글만 작게 */
const pastRead = (month) => `<div class="past-month"><p class="name">${range(month)}</p>${both(month.text)}</div>`;
function openMonth(year, m) {
  const month = year.months[m], place = document.getElementById(isGone(month) ? "past-month" : "month");
  if (!place) return;
  place.previousElementSibling?.closest(".past-months")?.querySelectorAll("button").forEach((one) => one.setAttribute("aria-pressed", "false"));
  document.querySelectorAll(`.pick${isGone(month) ? ".gone" : ":not(.gone)"} button`).forEach((one) => one.setAttribute("aria-pressed", Number(one.dataset.month) === m));
  const step = (to, label) => `<button data-month="${to}" ${year.months[to] && !isGone(year.months[to]) ? "" : "disabled"}>${label}</button>`;
  place.innerHTML = isGone(month) ? pastRead(month) : `${monthRead(year, month)}<div class="turn">${step(m - 1, "앞 달")}${step(m + 1, "다음 달")}</div>`;
}
function openLevel(year, level) {
  const from = year.calendar.countsFrom ?? year.start;
  document.querySelectorAll("[data-level]").forEach((one) => one.setAttribute("aria-pressed", one.dataset.level === level));
  document.getElementById("grade").innerHTML = `${gradeBoard(year.calendar.days, level, from, today)}${when(level === "caution", () => `<p class="small quiet">${CAUTION}</p>`)}`;
}
const monthProp = ({ start }) => `month-${start.slice(5, 7)}`;

/** 파일에서 이 표시로 시작하는 덩이는 새 쪽에 놓는다 */
const NEW_PAGE = "<!--새 쪽-->";
/** 끝난 달은 남은 달 뒤에 작게 둔다. 돌아보는 짧은 글만 있고 만남은 없다(AQ10-R5) */
const isGone = ({ end }) => end < today;

/** 묶음의 제목을 첫 덩이에 붙여 쪽 끝에 홀로 남지 않게 한다 */
const withTitle = (top, [first, ...rest]) => (first ? [top + first, ...rest] : []);

/** 파일의 덩이(V168의 규칙 그대로). 제목과 그림은 첫 단락과 한 덩이다 */
function chunks({ newYear: year }) {
  const { days, counts } = year.calendar, { sameName } = year.specialDays, special = specialOf(year, { today, still: true });
  const lead = (top, rendered) => [top + told(rendered)];
  const paragraphs = (top, list) => list.flatMap((one, i) => lead(i ? "" : top, one));
  const calendars = [...Map.groupBy(days, ({ date }) => date.slice(0, 7))].filter(([, list]) => list.at(-1).date >= today).map(([key, list]) => `<div><p class="name">${monthTitle(`${key}-01`)}</p>${numbered(list, today)}</div>`);
  const pairs = calendars.flatMap((one, i) => (i % 2 ? [] : [`<div class="two-months">${one}${calendars[i + 1] ?? ""}</div>`]));
  return [
    // 한눈에는 두 덩이다. 한 쪽에 들어가지 않으면 조심할 때부터 다음 쪽으로 간다
    title("한 해를 한눈에") + told(year.headline) + glanceRow(glanceOf(year, today), year.months, today) + glanceRows(glanceOf(year, today), ["good"], flowSign),
    glanceRows(glanceOf(year, today), ["caution", "remember"], flowSign),
    ...(hasSpecial(year) ? special.sheets().map((one, i) => (i ? "" : NEW_PAGE) + one) : []),
    ...paragraphs(head(title("타고난 사주"), chapterSheep("born")) + born(year.natal), year.natal.paragraphs),
    ...paragraphs(head(title("지금 지나는 10년"), chapterSheep("decade")) + when(year.daeun.period, () => decadeCells(year.daeun.period)), year.daeun.paragraphs),
    ...year.theme.paragraphs.flatMap((one, i) => lead((i ? "" : themeHead(year.theme)) + when(LETTER[i], () => `<p class="small quiet">${LETTER[i]}</p>`), one)), ...year.theme.meetings.flatMap((one) => lead(meetFigure(one, year.natal), one.text)),
    ...year.topics.flatMap((one, i) => [...paragraphs(NEW_PAGE + (i ? "" : topicsNote(year)) + topicHead(one), one.paragraphs), ...topicMonths(one, year.months)]),
    head(title("열두 달"), chapterSheep("months")) + when(year.months.filter(isGone).length >= 3, () => AHEAD),
    ...year.months.filter((month) => !isGone(month)).map((month) => `<div class="when-row month-head"><div>${flowSign(monthTone(month, glanceOf(year, today), today))}<h3 class="big">${range(month)}</h3></div>${picture({ kind: "alone", prop: monthProp(month) })}</div>${told(month.text)}${when(month.meeting, () => `<p class="small quiet">${text(month.meeting.text)}</p>`)}`),
    ...withTitle(`<h3 class="big">지나온 달</h3>`, year.months.filter(isGone).map(pastRead)), ...(year.months.filter(isGone).length >= 3 ? [PAST_CLOSING] : []),
    `${head(title("잘 풀리는 날, 조심할 날"), chapterSheep("calendar"))}${told(year.calendar.text)}<p class="facts small">${LEVELS.map(([level, label, key]) => `<span>${cell(level)}${COUNT_NAME[level]} ${counts[key]}일</span>`).join("")}</p><p class="small quiet">${CAUTION}</p>`, ...pairs,
    ...(sameName ? [sameDay(sameName, days)] : []),
    ...withTitle(title("특별한 날 풀이"), special.kinds.flatMap(special.fileItem)),
    ...(year.rarity ? [`${rarityHead(year.rarity)}<p class="rest">${text(year.rarity.text)}</p>`] : []),
    head(title("이 해를 보내며"), chapterSheep("end")) + told(year.wrap) + `<p class="small quiet">${DISCLAIMER}</p><p class="small quiet">${AI}</p>`,
  ];
}
function drawFile(data) {
  document.body.innerHTML = `<main class="report paper"></main>`;
  const paper = document.querySelector("main");
  const open = (markup = "", kind = "") => { paper.insertAdjacentHTML("beforeend", `<div class="leafpage ${kind}"><div class="body">${markup}</div><p class="foot"></p></div>`); return paper.lastElementChild.firstElementChild; };
  open(`<div>${front(data.name, data.newYear)}<p class="small">${PERIOD}</p></div>`, "front");
  let page = open();
  for (const chunk of chunks(data)) {
    const block = document.createElement("div");
    block.innerHTML = chunk;
    page.append(block);
    if ((chunk.startsWith(NEW_PAGE) || page.scrollHeight > page.clientHeight + 1) && page.children.length > 1) { block.remove(); page = open(); page.append(block); }
    if (page.scrollHeight > page.clientHeight + 1) console.log("쪽 넘침:", block.textContent.slice(0, 30), page.scrollHeight - page.clientHeight);
  }
  const pages = [...document.querySelectorAll(".leafpage")];
  const used = (one) => one.lastElementChild.getBoundingClientRect().bottom - one.getBoundingClientRect().top;
  // 절반을 채우지 못한 쪽(첫 쪽과 마지막 쪽은 뺌)의 남은 자리에는 쉬는 양을 놓는다
  const sparse = pages.slice(1, -1).map((one) => one.firstElementChild).filter((one) => used(one) < one.clientHeight / 2);
  sparse.forEach((one, i) => one.insertAdjacentHTML("beforeend", `<div class="resting">${chapterSheep(["nap", "back", "chew"][i % 3])}</div>`));
  pages.forEach((one, i) => (one.lastElementChild.textContent = `2027 신년 리포트 ${i + 1}/${pages.length}`));
  console.log("쪽마다 찬 비율:", pages.map((one) => Math.round((used(one.firstElementChild) / one.firstElementChild.clientHeight) * 100)).join(" "));
}

const data = await fetch(`/server/api/examples/new-year-report-${query.get("who") ?? "me"}.json`).then((response) => response.json());
imitate(data.newYear);
const year = data.newYear;
if (query.has("nospecial")) Object.assign(year, { specialDays: {}, tags: [] }); // 2028년 2월 초에 만든 리포트
year.tags = year.tags.slice(0, Number(query.get("tags") ?? 4));
await Promise.all(['17px "Gowun Dodum"', "600 17px Pretendard"].map((font) => document.fonts.load(font)));
if (query.get("screen") === "file") drawFile(data);
else {
  document.body.innerHTML = screenReport(data);
  const now = year.months.findIndex(({ end }) => end >= today);
  openMonth(year, Number(query.get("month") ?? Math.max(now, 0)));
  const firstLevel = query.get("level") ?? gradesLeft(year.calendar.counts)[0]?.[0];
  if (firstLevel) openLevel(year, firstLevel);
  document.addEventListener("click", ({ target }) => {
    const month = target.closest("[data-month]"), level = target.closest("[data-level]");
    if (month) openMonth(year, Number(month.dataset.month));
    if (level) openLevel(year, level.dataset.level);
  });
}
document.body.dataset.ready = "yes";
