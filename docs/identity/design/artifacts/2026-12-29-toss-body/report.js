// 본문(?screen 없음)과 내려받는 파일(?screen=file). ?who=me|mom, ?tags=0~4, ?month=0~11, ?late(눈여겨볼 달 없음), ?still
const TOPICS_TITLE = "일, 돈, 관계, 몸과 마음";
const themeBand = (theme) => band("--hot", `<p class="name">2027년 정미년</p><h2 class="big">${text(theme.title)}</h2><div class="letters" lang="ko-Hani" aria-hidden="true"><b>丁</b><b>未</b></div>`);
const topicBand = ({ topic, notableMonths }, months) => band(TOPIC[topic][1], `<h3 class="big">${TOPIC[topic][0]}</h3>${topicFigure(notableMonths, months)}`);
const bestBand = (best) => band("--hot", `<h3 class="name">2027년에 가장 좋은 날</h3><p class="on-day"><span class="huge">${day(best.date)}</span><span class="name">${weekday(best.date)}</span></p>`);
const tripBand = (trip) => band("--blue", `<h3 class="name">여행 가기 좋은 날</h3><p class="big">${range(trip)}</p><p class="huge">${DIRECTION[trip.direction]}</p>`);
const rarityBand = (rarity) => band("--night", `<h2 class="name">같은 2027년을 만나는 사람</h2>${when(rarity, () => `<p class="big">${crowd(rarity)}</p><p class="small">${text(rarity.text)}</p>`)}`);
const LETTER = ["올해 하늘의 글자, 정", "올해 땅의 글자, 미"];

function screenReport({ name, number, newYear: year }) {
  const { days, counts } = year.calendar, tags = sampleTags(days), { best, trip, promise, sameName } = year.specialDays;
  const section = (id, content) => `<section ${id ? `id="${id}"` : ""} class="see">${content}</section>`;
  const body = (...parts) => `<div class="text">${parts.join("")}</div>`;
  const button = (key, label, glyph = "") => `<button data-key="${key}" aria-pressed="false">${glyph}${label}</button>`;
  return `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div><main class="report">
    <header class="band see"><h1 class="big">${name}의 2027년</h1>${coverLines(days)}<p class="small">선 하나가 하루예요. 위로 길수록 잘 풀리고, 아래로 내려온 날은 조심할 날이에요.</p><div>${told(year.headline).join("")}</div><p class="small">${PERIOD}</p><button class="btn paper">첫 이야기 다시 보기</button><button class="btn line">내려받기와 공유</button></header>
    <nav class="strip" data-scroll aria-label="항목">${[["born", "한 해"], ["topics", "주제"], ["months", "열두 달"], ["calendar", "달력"], ["special", "특별한 날"]].map(([id, label], i) => `<a href="#${id}" ${i ? "" : 'aria-current="true"'}>${label}</a>`).join("")}</nav>
    ${section("born", body(`<h2 class="big">타고난 사주</h2>`, bornFigure(year.natal), ...year.natal.paragraphs.map(both)))}
    ${section("", body(`<h2 class="big">지금 지나는 10년</h2>`, when(year.daeun.period, () => decadeFigure(year.daeun.period)), ...year.daeun.paragraphs.map(both)))}
    ${section("", themeBand(year.theme) + body(...year.theme.paragraphs.map((p, i) => `<div>${when(LETTER[i], () => `<p class="small quiet">${LETTER[i]}</p>`)}${told(p).join("")}</div>`), ...year.theme.meetings.map((one) => meetFigure(one, year.natal) + both(one.text))))}
    <div id="topics">${year.topics.map((one) => section("", topicBand(one, year.months) + body(...one.paragraphs.map(both), ...one.notableMonths.map(notableRow(one.topic))))).join("")}</div>
    ${section("months", band("--sun", `<h2 class="big">열두 달</h2><p class="small">달을 누르면 그달 이야기가 나와요. 막대가 높을수록 힘이 붙는 달이에요.</p><div class="pick" role="group" aria-label="달 고르기">${year.months.map((month, m) => `<button class="${month.flow}" data-month="${m}" aria-label="${range(month)}, ${FLOW[month.flow]}"><i style="--k:${m}"></i>${monthOf(month.start)}</button>`).join("")}</div>`) + `<div class="text" id="month" aria-live="polite"></div>`)}
    ${section("calendar", body(`<h2 class="big">한 해를 한 장에</h2>`, both(year.calendar.text), `<div class="marks">${LEVELS.map(([level, label, key]) => button(level, `${label} ${counts[key]}일`, mark(level))).join("")}${tags.filter((tag) => !tag.whole).map((tag) => button(`tag-${tags.indexOf(tag)}`, tag.name)).join("")}</div>`, sheet366(days), when(sameName, () => `<div class="when-row"><p class="name">${day(sameName.date)}, 정미가 세 번 겹친 날</p><p class="rest">${text(sameName.text)}</p></div>`)))}
    <div id="special">${when(best, () => section("", bestBand(best) + body(both(best.text))))}${when(trip, () => section("", tripBand(trip) + body(both(trip.text))))}
    ${tags.map((tag, k) => section("", tagBand(tag, k, days) + body(`<div><p class="first">이름표의 첫 문장이 놓이는 자리예요.</p><p class="rest">왜 이런 날이 많은지, 그날 무엇을 하면 좋은지 두세 문장으로 이어 적어요.</p></div>`))).join("")}
    ${when(promise, () => section("", body(`<h3 class="big">약속을 잡기 좋은 날</h3>`, `<p class="dates3">${promise.dates.map((date) => `<span>${day(date)}</span>`).join("")}</p>`, both(promise.text))))}</div>
    ${section("", rarityBand(year.rarity) + body(both(year.wrap), `<p class="small quiet">${DISCLAIMER}</p>`, `<button class="btn fill">내려받기와 공유</button>`, `<div><p class="small quiet">리포트 번호</p><p class="number">${number}</p><p class="small quiet">2029년 2월 4일까지 보관해요.</p><button class="text-btn">이 리포트 지우기</button></div>`))}</main>`;
}

function openMonth(year, m) {
  const month = year.months[m], days = year.calendar.days.filter(({ date }) => month.start <= date && date <= month.end);
  document.querySelectorAll(".pick button").forEach((button, k) => button.setAttribute("aria-pressed", k === m));
  document.getElementById("month").innerHTML = `<div><p class="small quiet">${FLOW[month.flow]}</p><h3 class="big">${range(month)}</h3></div>${both(month.text)}${when(month.meeting, () => `<p class="small quiet">${text(month.meeting.text)}</p>`)}${numbered(days)}<div class="turn"><button data-month="${m - 1}" ${m ? "" : "disabled"}>이전 달</button><button data-month="${m + 1}" ${m < 11 ? "" : "disabled"}>다음 달</button></div>`;
}
function light(year, key, on) {
  const tag = key.startsWith("tag-") && sampleTags(year.calendar.days)[Number(key.slice(4))];
  const chosen = ({ date, luckLevel }) => (tag ? (tag.period ? tag.period.start <= date && date <= tag.period.end : tag.allDates.includes(date)) : luckLevel === key);
  document.querySelector(".sheet366").classList.toggle("only", on);
  year.calendar.days.forEach((one) => document.querySelector(`.on-${one.date}`).classList.toggle("lit", on && chosen(one)));
  document.querySelectorAll("[data-key]").forEach((button) => button.setAttribute("aria-pressed", on && button.dataset.key === key));
}

/** 파일의 덩이. 덩이는 나누지 않고 차례로 채운다. 제목과 그림은 첫 단락 전체와 한 덩이이고, 새 항목도 남은 자리에서 이어 시작한다 */
function chunks({ newYear: year }) {
  const { days } = year.calendar, { best, trip, promise, sameName } = year.specialDays, tags = sampleTags(days);
  const lead = (head, rendered) => [head + told(rendered).join("")];
  const paragraphs = (head, list) => list.flatMap((one, i) => lead(i ? "" : head, one));
  const title = (words) => `<h2 class="big">${words}</h2>`;
  const calendars = [...Map.groupBy(days, ({ date }) => date.slice(0, 7))].map(([key, list]) => `<div><p class="name">${Number(key.slice(5))}월</p>${numbered(list)}</div>`);
  const pairs = calendars.flatMap((one, i) => (i % 2 ? [] : [`<div class="two-months">${one}${calendars[i + 1] ?? ""}</div>`]));
  return [
    ...paragraphs(title("타고난 사주") + bornFigure(year.natal), year.natal.paragraphs),
    ...paragraphs(title("지금 지나는 10년") + when(year.daeun.period, () => decadeFigure(year.daeun.period)), year.daeun.paragraphs),
    ...year.theme.paragraphs.flatMap((one, i) => lead((i ? "" : themeBand(year.theme)) + (LETTER[i] ? `<p class="small quiet">${LETTER[i]}</p>` : ""), one)), ...year.theme.meetings.flatMap((one) => lead(meetFigure(one, year.natal), one.text)),
    ...year.topics.flatMap((one) => [...paragraphs(topicBand(one, year.months), one.paragraphs), ...one.notableMonths.map(notableRow(one.topic))]),
    ...year.months.flatMap((month, m) => [...lead(`${m ? "" : band("--sun", title("열두 달"))}<div class="when-row"><p class="small quiet">${FLOW[month.flow]}</p><h3 class="big">${range(month)}</h3></div>`, month.text), ...(month.meeting ? [`<p class="small quiet">${text(month.meeting.text)}</p>`] : [])]),
    `${title("한 해 달력")}${told(year.calendar.text).join("")}<p class="facts small">${LEVELS.map(([, label, key]) => `<span>${label} ${year.calendar.counts[key]}일</span>`).join("")}</p>${pairs[0]}`, ...pairs.slice(1),
    ...(sameName ? [`<p class="name">${day(sameName.date)}, 정미가 세 번 겹친 날</p><p class="rest">${text(sameName.text)}</p>`] : []),
    ...(best ? lead(bestBand(best), best.text) : []), ...(trip ? lead(tripBand(trip), trip.text) : []),
    ...tags.map((tag, k) => `${tagBand(tag, k, days)}<p class="first">이름표의 첫 문장이 놓이는 자리예요.</p><p class="rest">왜 이런 날이 많은지, 그날 무엇을 하면 좋은지 두세 문장으로 이어 적어요.</p>`),
    ...(promise ? lead(`${title("약속을 잡기 좋은 날")}<p class="dates3">${promise.dates.map((date) => `<span>${day(date)}</span>`).join("")}</p>`, promise.text) : []),
    rarityBand(year.rarity),
    told(year.wrap).join("") + `<p class="small quiet">${DISCLAIMER}</p>`,
  ];
}
function drawFile(data) {
  document.body.innerHTML = `<main class="report paper"></main>`;
  const paper = document.querySelector("main");
  const open = (markup = "", kind = "") => { paper.insertAdjacentHTML("beforeend", `<div class="leafpage ${kind}"><div class="body">${markup}</div><p class="foot"></p></div>`); return paper.lastElementChild.firstElementChild; };
  open(`<div><h1 class="big">${data.name}의 2027년</h1>${coverLines(data.newYear.calendar.days)}${told(data.newYear.headline).join("")}<p class="small">${PERIOD}</p></div>`, "front");
  let page = open();
  for (const chunk of chunks(data)) {
    const block = document.createElement("div");
    block.innerHTML = chunk;
    page.append(block);
    if (page.scrollHeight > page.clientHeight + 1 && page.children.length > 1) { block.remove(); page = open(); page.append(block); }
    if (page.scrollHeight > page.clientHeight + 1) console.log("쪽 넘침:", block.textContent.slice(0, 30));
  }
  const pages = [...document.querySelectorAll(".leafpage")];
  const used = (body) => body.lastElementChild.getBoundingClientRect().bottom - body.getBoundingClientRect().top;
  // 이름표 그림은 그 쪽에 남은 높이만큼 키운다. 80에서 260까지
  document.querySelectorAll(".leafpage .band .scale").forEach((scale) => { const body = scale.closest(".body"), figure = scale.previousElementSibling; figure.style.height = `${Math.min(260, 80 + Math.max(0, body.clientHeight - used(body)))}px`; });
  pages.forEach((one, i) => (one.lastElementChild.textContent = `2027 신년 리포트 ${i + 1}/${pages.length}`));
  const filled = pages.map((one) => Math.round(used(one.firstElementChild) / one.firstElementChild.clientHeight * 100));
  console.log("쪽마다 찬 비율:", filled.join(" "));
}

fetch(`../2026-12-29-toss-report/report-${query.get("who") ?? "me"}.json`).then((response) => response.json()).then(async (data) => {
  await document.fonts.load('17px "Gowun Dodum"'); await document.fonts.load("600 17px Pretendard"); await document.fonts.load("700 17px Pretendard");
  if (query.get("screen") === "file") return drawFile(data);
  const year = data.newYear;
  if (query.has("late")) year.topics.forEach((one) => (one.notableMonths = [])); // 늦게 만든 리포트
  document.body.innerHTML = screenReport(data);
  openMonth(year, Number(query.get("month") ?? 0));
  document.addEventListener("click", ({ target }) => {
    const month = target.closest("[data-month]"), key = target.closest("[data-key]");
    if (month) openMonth(year, Number(month.dataset.month));
    if (key) light(year, key.dataset.key, key.getAttribute("aria-pressed") !== "true");
  });
  const seen = new IntersectionObserver((found) => found.filter((one) => one.isIntersecting).forEach(({ target }) => { target.classList.add("seen"); seen.unobserve(target); }));
  if (!query.has("still")) document.querySelectorAll(".see").forEach((part) => seen.observe(part));
});
