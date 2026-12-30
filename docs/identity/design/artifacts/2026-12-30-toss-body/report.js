// 본문(?screen 없음)과 내려받는 파일(?screen=file). ?who=me|mom, ?tags=0~4, ?month=0~11, ?today=2027-07-01(만든 날), ?pick=tag-0(달력에서 고른 것), ?old(새 값이 없는 앞 리포트)
import { cell, cellKey, monthTitle, pickedBy, written, DIRECTION, FLOW, LEVELS, PROPS, TOPIC, at, bornFigure, both, chapterSheep, crowd, day, decadeFigure, flowTone, foundDates, glanceOf, glanceRows, head, levelKey, levelTone, meetFigure, monthOf, notableRow, numbered, picture, propOf, query, range, receivedProps, sheet366, tagDates, tagHead, tagLines, tagPoses, text, told, topicFigure, weekday, when, yearLines } from "./parts.js";

const DISCLAIMER = "재미와 참고로 읽는 풀이예요. 건강, 돈, 법에 관한 결정은 전문가와 상의해 주세요.";
const PERIOD = "2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요.";
const BASIS = "달력은 그날의 기운이 나에게 맞는지를 보고, 특별한 날은 그날의 글자가 내 사주의 글자와 짝이 되는지를 봐요. 그래서 특별한 날이 달력에서는 무난한 날일 수 있어요.";
const LETTER = ["올해 하늘의 글자, 정", "올해 땅의 글자, 미"];
const today = query.get("today") ?? "2027-01-02";
/** 특별한 날이 하나라도 있는가. 없으면 장과 항목 띠의 칸, 달력의 버튼 줄을 뺀다 */
const hasSpecial = ({ specialDays: { best, trip, promise }, tags }) => Boolean(best || trip || promise || tags.length);
/** 약속의 날이나 이름표가 드는 날 가운데 달력에서 무난한 날이 있는가. 있을 때만 기준이 다르다고 알린다(AQ10-S2) */
const meetsNeutral = (year) => {
  const special = new Set([...(year.specialDays.promise?.dates ?? []), ...year.tags.flatMap(({ allDates = [] }) => allDates)]);
  return year.calendar.days.some(({ date, luckLevel }) => special.has(date) && luckLevel === "neutral");
};
/** 주제에서 꼽은 달과 열두 달의 흐름이 다른가. 다를 때만 알린다 */
const topicsDiffer = ({ topics, months }) => topics.some(({ notableMonths }) => notableMonths.some(({ kind, start }) => months.find((month) => month.start === start)?.flow !== kind));
const MONTH_BASIS = "일이나 돈에서 꼽은 달은 그 한 가지만 보고, 열두 달은 그달 전체를 봐요. 그래서 둘이 다를 수 있어요.";
const AI = "양과 스티커 그림은 생성형 AI로 그렸어요. 풀이 글도 AI로 써서 다듬은 것을 사주 계산에 맞춰 골랐어요.";
const CAUTION = "조심할 날은 나쁜 일이 생기는 날이 아니라, 큰 결정과 말을 줄이면 좋은 날이에요.";
const COUNT_NAME = { very_good: "아주 잘 풀림", good: "잘 풀림", neutral: "무난", caution: "조심" };
/** 이보다 적게 남으면 고르지 않고 모두 펼친다 */
const PICK_FROM = 4;
const title = (words) => `<h2 class="big">${words}</h2>`;

const themeHead = (theme) => head(`<p class="name">2027년 정미년</p><h2 class="big">${text(theme.title)}</h2>`, chapterSheep("theme", "balloons"));
const topicHead = ({ topic }) => head(`<h3 class="big">${TOPIC[topic][0]}</h3>`, chapterSheep(topic), TOPIC[topic][1]);
/** 한 해의 글 뒤에 놓는 달의 묶음. 막대는 첫 달의 글과 한 덩이다 */
const topicMonths = (one, months) => one.notableMonths.map(notableRow(one.topic)).map((row, i) => `<div class="topic-months">${i ? "" : topicFigure(one, months)}${row}</div>`);
const bestHead = (best) => head(`<h3 class="name">2027년에 가장 좋은 날</h3><p class="big">${day(best.date)}</p><p class="name">${weekday(best.date)}</p>`, chapterSheep("best", PROPS.best));
const tripHead = (trip) => head(`<h3 class="name">여행 가기 좋은 날</h3><p class="big">${range(trip)}</p><p class="name">${DIRECTION[trip.direction]}</p>`, chapterSheep("trip"));
const rarityHead = (rarity) => head(`<h2 class="name">같은 2027년을 만나는 사람</h2><p class="big">${crowd(rarity)}</p>`, chapterSheep("wow"));
const front = (name, year) => `<header class="film front-page">${picture({ kind: "share", props: receivedProps(year) })}<h1 class="name">${name}의 2027년</h1><p class="big">${text(year.theme.title)}</p></header>`;
const sameDay = (sameName, days) => `<div class="when-row"><p class="name">${day(sameName.date)}, 정미가 세 번 겹친 날</p>${levelTone(days.find(({ date }) => date === sameName.date).luckLevel)}<p class="rest">${text(sameName.text)}</p></div>`;
const promiseWords = (promise) => `<h3 class="big">약속을 잡기 좋은 날</h3><p class="chips">${promise.dates.map((date) => `<span>${day(date)}</span>`).join("")}</p>`;

/** 달력에서 고를 수 있는 것: 네 등급과 특별한 날 모두 */
function choices({ calendar: { days }, tags, specialDays: { best, trip, promise } }) {
  const within = ({ start, end }) => days.map(({ date }) => date).filter((date) => start <= date && date <= end);
  return Object.fromEntries([
    ...LEVELS.map(([level]) => [level, days.filter(({ luckLevel }) => luckLevel === level).map(({ date }) => date)]),
    best && ["best", [best.date]], trip && ["trip", within(trip)], promise && ["promise", promise.dates],
    ...tags.map((tag, k) => (tag.allDates || tag.period) && [`tag-${k}`, tag.allDates ?? (tag.allPeriods ?? [tag.period]).flatMap(within)]),
  ].filter(Boolean));
}
const prop = (name) => `<img src="/docs/identity/design/web/toss/story/img/${name}.webp" alt="">`;
const button = (key, label, glyph = "") => `<button data-key="${key}" aria-pressed="false">${glyph}${label}</button>`;
const seeAll = (key, n) => `<button class="link" data-jump="${key}">달력에서 ${n}일 모두 보기</button>`;

function monthPicker(months) {
  const one = (month) => `<button class="${month.flow}" data-month="${months.indexOf(month)}" aria-label="${range(month)}, ${FLOW[month.flow]}">${when(month.end >= today, () => `<i class="bar" style="--k:${months.indexOf(month)}"></i>`)}${monthOf(month.start)}월</button>`;
  const ahead = months.filter((month) => !isGone(month)), gone = months.filter(isGone);
  return { ahead, gone, picker: `<div class="pick" role="group" aria-label="달 고르기">${ahead.map(one).join("")}</div>`, goneRow: `<div class="pick gone" role="group" aria-label="지나온 달">${gone.map(one).join("")}</div>` };
}
/** 늦게 산 사람에게 남은 달을 묶어 말하는 머리글(server의 값) */
const AHEAD = "<p class=\"first\">남은 달은 이미 꺼낸 말의 답을 듣는 때예요.</p><p class=\"rest\">새 일을 벌이기보다 여름에 시작한 일 하나를 골라 마무리해 보세요.</p>";
const PAST_CLOSING = "<p class=\"first\">2월과 11월에 사람을 얻고 7월에 많이 썼던 앞이었어요.</p><p class=\"rest\">그때 가까워진 사람이 남은 달의 도움이에요. 많이 쓴 달의 버릇 하나만 고쳐도 끝이 가벼워져요.</p>";

function screenReport({ name, number, newYear: year }) {
  const { days, counts } = year.calendar, { tags } = year, poses = tagPoses(tags), { best, trip, promise, sameName } = year.specialDays, found = choices(year);
  const { ahead, gone, picker, goneRow } = monthPicker(year.months);
  const section = (id, content) => `<section ${id ? `id="${id}"` : ""} class="see">${content}</section>`;
  const body = (...parts) => `<div class="text">${parts.join("")}</div>`;
  const strip = [["glance", "한눈에"], ["born", "한 해"], ["topics", "주제"], ["months", "열두 달"], ["calendar", "달력"], ["special", "특별한 날"]].filter(([id]) => (id !== "glance" || !query.has("old")) && (id !== "special" || hasSpecial(year)));
  return `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div><main class="report">${front(name, year)}
    <nav class="strip" data-scroll aria-label="항목">${strip.map(([id, label], i) => `<a href="#${id}" ${i ? "" : 'aria-current="true"'}>${label}</a>`).join("")}</nav>
    ${when(!query.has("old"), () => section("glance", body(title("한 해를 한눈에"), glanceRows(glanceOf(year, today)))))}
    ${section("", body(`<div>${told(year.headline)}</div>`, yearLines(days), levelKey(), `<p class="small quiet">선 하나가 하루예요. ${PERIOD}</p>`, `<div class="turn"><button>첫 장면 다시 보기</button><button>내려받기와 공유</button></div>`))}
    ${section("born", head(title("타고난 사주"), chapterSheep("born")) + body(bornFigure(year.natal), ...year.natal.paragraphs.map(both)))}
    ${section("", head(title("지금 지나는 10년"), chapterSheep("decade"), "--sun") + body(when(year.daeun.period, () => decadeFigure(year.daeun.period)), ...year.daeun.paragraphs.map(both)))}
    ${section("", themeHead(year.theme) + body(...year.theme.paragraphs.map((p, i) => `<div>${when(LETTER[i], () => `<p class="small quiet">${LETTER[i]}</p>`)}${told(p)}</div>`), ...year.theme.meetings.map((one) => meetFigure(one, year.natal) + both(one.text))))}
    <div id="topics">${year.topics.map((one) => section("", topicHead(one) + body(...one.paragraphs.map(both), topicMonths(one, year.months).join("")))).join("")}</div>
    ${section("months", head(`${title("열두 달")}${when(ahead.length >= PICK_FROM, () => `<p class="small">달을 누르면 그달 이야기가 나와요.</p>`)}`, chapterSheep("months")) + body(when(gone.length >= 3, () => `<div>${AHEAD}</div>`), when(ahead.length >= PICK_FROM, () => picker), `<p class="key">${["good", "caution"].map((flow) => flowTone(flow).replaceAll(/<\/?p/g, (tag) => tag.replace("p", "span"))).join("")}</p>`, when(topicsDiffer(year), () => `<p class="small quiet">${MONTH_BASIS}</p>`)) + `${ahead.length < PICK_FROM ? ahead.map((month, i) => `<div class="text">${monthRead(year, month, !i)}</div>`).join("") : `<div class="text" id="month" aria-live="polite"></div>`}${when(gone.length, () => `<div class="text past-months"><h3 class="name">지나온 달</h3>${goneRow}<div id="past-month" aria-live="polite"></div>${when(gone.length >= 3, () => `<div>${PAST_CLOSING}</div>`)}</div>`)}`)}
    ${section("calendar", head(title("하루하루 달력"), chapterSheep("calendar"), "--mint") + body(both(year.calendar.text), `<p class="small quiet">누르면 그날만 남고, 아래에 날짜가 나와요.</p>`, `<div class="marks">${LEVELS.map(([level, label, key]) => button(level, `${label} ${counts[key]}일`, levelTone(level).match(/<svg.*<\/svg>/)[0])).join("")}</div>`, `<p class="small quiet">${CAUTION}</p>`, when(hasSpecial(year), () => `<div class="marks">${[best && button("best", "가장 좋은 날", prop(PROPS.best)), trip && button("trip", "여행 가기 좋은 날", prop(PROPS.trip)), promise && button("promise", "약속을 잡기 좋은 날", prop("clover")), ...tags.map((tag, k) => found[`tag-${k}`] && button(`tag-${k}`, text(tag.title), prop(propOf(tag))))].filter(Boolean).join("")}</div>`), `<div id="found" aria-live="polite"></div>`, sheet366(days, today), when(sameName, () => sameDay(sameName, days))))}
    <div id="special">${when(hasSpecial(year), () => section("", body(title("특별한 날"), when(meetsNeutral(year), () => `<p class="small quiet">${BASIS}</p>`))))}${when(best, () => section("", bestHead(best) + body(both(best.text))))}${when(trip, () => section("", tripHead(trip) + body(both(trip.text))))}
    ${tags.map((tag, k) => section("", tagHead(tag, k, poses[k]) + body(tagLines(tag, days), tagDates(tag, tags.findIndex((one) => pickedBy(one) === pickedBy(tag)) === k), when(!written(tag).all, () => seeAll(`tag-${k}`, found[`tag-${k}`].length)), both(tag.text)))).join("")}
    ${when(promise, () => section("", body(promiseWords(promise), both(promise.text))))}</div>
    ${when(year.rarity, () => section("", rarityHead(year.rarity) + body(`<p class="rest">${text(year.rarity.text)}</p>`)))}
    ${section("", head(title("이 해를 보내며"), chapterSheep("end")) + body(both(year.wrap), `<p class="small quiet">${DISCLAIMER}</p><p class="small quiet">${AI}</p>`, `<button class="btn fill">내려받기와 공유</button>`, `<div><p class="small quiet">리포트 번호</p><p class="number">${number}</p><p class="small quiet">2029년 2월 4일까지 보관해요.</p><button class="text-btn">이 리포트 지우기</button></div>`))}</main>`;
}

/** 남은 달 하나: 흐름, 기간, 소품, 풀이, 만남, 날짜 달력 */
function monthRead(year, month, withKey = true) {
  const days = year.calendar.days.filter(({ date }) => month.start <= date && date <= month.end);
  return `<div class="month-head"><div>${flowTone(month.flow)}<h3 class="big">${range(month)}</h3></div>${picture({ kind: "alone", prop: monthProp(month) })}</div>${both(month.text)}${when(month.meeting, () => `<p class="small quiet">${text(month.meeting.text)}</p>`)}${numbered(days)}${when(withKey, cellKey)}`;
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
const monthProp = ({ start }) => `month-${start.slice(5, 7)}`;

function choose(year, key, on) {
  const dates = on ? choices(year)[key] : [];
  document.querySelector(".sheet366").classList.toggle("only", on);
  document.querySelectorAll(".sheet366 .lit").forEach((one) => one.classList.remove("lit"));
  dates.forEach((date) => document.querySelectorAll(`.on-${date}`).forEach((one) => one.classList.add("lit")));
  document.querySelectorAll("[data-key]").forEach((one) => one.setAttribute("aria-pressed", on && one.dataset.key === key));
  document.getElementById("found").innerHTML = on ? foundDates(dates) : "";
}

/** 파일에서 이 표시로 시작하는 덩이는 새 쪽에 놓는다 */
const NEW_PAGE = "<!--새 쪽-->";
/** 끝난 달은 남은 달 뒤에 작게 둔다. 돌아보는 짧은 글만 있고 만남은 없다(AQ10-R5) */
const isGone = ({ end }) => end < today;

/** 묶음의 제목을 첫 덩이에 붙여 쪽 끝에 홀로 남지 않게 한다 */
const withTitle = (top, [first, ...rest]) => (first ? [top + first, ...rest] : []);

/** 파일의 덩이(V168의 규칙 그대로). 제목과 그림은 첫 단락과 한 덩이다 */
function chunks({ newYear: year }) {
  const { days, counts } = year.calendar, { tags } = year, poses = tagPoses(tags), { best, trip, promise, sameName } = year.specialDays;
  const lead = (top, rendered) => [top + told(rendered)];
  const paragraphs = (top, list) => list.flatMap((one, i) => lead(i ? "" : top, one));
  const calendars = [...Map.groupBy(days, ({ date }) => date.slice(0, 7))].filter(([, list]) => list.at(-1).date >= today).map(([key, list]) => `<div><p class="name">${monthTitle(`${key}-01`)}</p>${numbered(list, today)}</div>`);
  const pairs = calendars.flatMap((one, i) => (i % 2 ? [] : [`<div class="two-months">${one}${calendars[i + 1] ?? ""}</div>`]));
  return [
    // 비슷한 달이 있으면 글이 길어 두 쪽으로 나눈다
    ...(glanceOf(year, today).months.length > 1 ? [["good"], ["caution", "remember"]] : [undefined]).map((only) => title("한 해를 한눈에") + glanceRows(glanceOf(year, today), only)),
    told(year.headline) + yearLines(days) + levelKey(),
    ...paragraphs(head(title("타고난 사주"), chapterSheep("born")) + bornFigure(year.natal), year.natal.paragraphs),
    ...paragraphs(head(title("지금 지나는 10년"), chapterSheep("decade"), "--sun") + when(year.daeun.period, () => decadeFigure(year.daeun.period)), year.daeun.paragraphs),
    ...year.theme.paragraphs.flatMap((one, i) => lead((i ? "" : themeHead(year.theme)) + when(LETTER[i], () => `<p class="small quiet">${LETTER[i]}</p>`), one)), ...year.theme.meetings.flatMap((one) => lead(meetFigure(one, year.natal), one.text)),
    ...year.topics.flatMap((one) => [...paragraphs(NEW_PAGE + topicHead(one), one.paragraphs), ...topicMonths(one, year.months)]),
    ...year.months.filter((month) => !isGone(month)).map((month, m) => `${m ? "" : head(title("열두 달"), chapterSheep("months")) + when(year.months.filter(isGone).length >= 3, () => AHEAD)}<div class="when-row month-head"><div>${flowTone(month.flow)}<h3 class="big">${range(month)}</h3></div>${picture({ kind: "alone", prop: monthProp(month) })}</div>${told(month.text)}${when(month.meeting, () => `<p class="small quiet">${text(month.meeting.text)}</p>`)}`),
    ...withTitle(`<h3 class="big">지나온 달</h3>`, year.months.filter(isGone).map(pastRead)), ...(year.months.filter(isGone).length >= 3 ? [PAST_CLOSING] : []),
    `${head(title("하루하루 달력"), chapterSheep("calendar"), "--mint")}${told(year.calendar.text)}<p class="facts small">${LEVELS.map(([level, label, key]) => `<span>${cell(level)}${COUNT_NAME[level]} ${counts[key]}일</span>`).join("")}</p><p class="small quiet">${CAUTION}</p>`, ...pairs,
    ...(sameName ? [sameDay(sameName, days)] : []),
    ...withTitle(title("특별한 날") + when(meetsNeutral(year), () => `<p class="small quiet">${BASIS}</p>`), [
      ...(best ? lead(bestHead(best), best.text) : []), ...(trip ? lead(tripHead(trip), trip.text) : []),
      ...tags.map((tag, k) => tagHead(tag, k, poses[k]) + tagLines(tag, days) + (tag.allDates ? foundDates(tag.allDates) : `<p class="chips">${(tag.allPeriods ?? [tag.period]).filter(Boolean).map((one) => `<span>${range(one)}</span>`).join("")}</p>`) + told(tag.text)),
      ...(promise ? lead(promiseWords(promise), promise.text) : []),
    ]),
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
const year = data.newYear;
if (query.has("nobest")) delete year.specialDays.best; // 가장 좋은 날이 없는 리포트(AQ10-R4)
if (query.has("runs")) Object.assign(year.tags[2], { kind: "good_days_run", family: "timing", title: { segments: [{ text: "좋은 날이 잇따르는 며칠" }] }, count: { unit: "day", value: 4 }, period: { start: "2027-03-24", end: "2027-03-27" }, allPeriods: ["03-24", "05-11", "06-20", "08-15", "10-02", "11-19"].slice(0, Number(query.get("runs"))).map((date) => ({ start: `2027-${date}`, end: `2027-${date.slice(0, 3)}${String(Number(date.slice(3)) + 3).padStart(2, "0")}` })) }); // 이어지는 며칠이 여러 번인 사람
if (query.has("nospecial")) Object.assign(year, { specialDays: {}, tags: [] }); // 2028년 2월 초에 만든 리포트
year.tags = year.tags.slice(0, Number(query.get("tags") ?? 4));
await Promise.all(['17px "Gowun Dodum"', "600 17px Pretendard"].map((font) => document.fonts.load(font)));
if (query.get("screen") === "file") drawFile(data);
else {
  document.body.innerHTML = screenReport(data);
  const now = year.months.findIndex(({ end }) => end >= today);
  openMonth(year, Number(query.get("month") ?? Math.max(now, 0)));
  if (query.has("pick")) choose(year, query.get("pick"), true);
  document.addEventListener("click", ({ target }) => {
    const month = target.closest("[data-month]"), key = target.closest("[data-key]"), jump = target.closest("[data-jump]");
    if (month) openMonth(year, Number(month.dataset.month));
    if (key) choose(year, key.dataset.key, key.getAttribute("aria-pressed") !== "true");
    if (jump) { choose(year, jump.dataset.jump, true); document.getElementById("found").scrollIntoView({ block: "center" }); }
  });
}
document.body.dataset.ready = "yes";
