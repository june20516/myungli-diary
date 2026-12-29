// 본문 시안. 글은 server가 준 그대로이고, 첫 문장만 굵게 세운다.
const STEM = { gap: ["甲", "갑", "wood"], eul: ["乙", "을", "wood"], byeong: ["丙", "병", "fire"], jeong: ["丁", "정", "fire"], mu: ["戊", "무", "earth"], gi: ["己", "기", "earth"], gyeong: ["庚", "경", "metal"], sin: ["辛", "신", "metal"], im: ["壬", "임", "water"], gye: ["癸", "계", "water"] };
const BRANCH = { ja: ["子", "자", "water"], chuk: ["丑", "축", "earth"], in: ["寅", "인", "wood"], myo: ["卯", "묘", "wood"], jin: ["辰", "진", "earth"], sa: ["巳", "사", "fire"], o: ["午", "오", "fire"], mi: ["未", "미", "earth"], sin: ["申", "신", "metal"], yu: ["酉", "유", "metal"], sul: ["戌", "술", "earth"], hae: ["亥", "해", "water"] };
const ELEMENT = { wood: "목", fire: "화", earth: "토", metal: "금", water: "수" };
const PLACE = { hour: "태어난 시간", day: "태어난 날", month: "태어난 달", year: "태어난 해" };
const TOPIC = { work: "일", money: "돈", people: "관계", rest: "몸과 마음" };
const KIND = { good: "잘 풀리는 달", busy: "챙길 것이 많은 달", caution: "조심할 달" }, REST = { good: "몸이 가벼운 달", busy: "머리가 바쁜 달", caution: "몸을 아끼면 좋은 달" };
const FLOW = { good: "힘이 붙는 달", neutral: "무난한 달", caution: "쉬어 가는 달" };
const glyph = ([hanja, sound, element]) => `<span class="glyph ${element}"><span aria-hidden="true">${hanja}</span><i>${sound}</i></span>`;
const told = (rendered) => { const [lead, rest] = split(text(rendered)); return `<p class="lead">${lead}</p>${rest ? `<p class="rest">${rest}</p>` : ""}`; };
const span = ({ start, end }) => `${md(start)} ~ ${md(end)}`;
const at12 = (month) => year.months.findIndex(({ start }) => start === month.start);
const COLORS = { very_good: "#ffd27a", good: "#d9b77a", neutral: "rgba(255,255,255,.2)", caution: "rgba(20,32,23,.6)" };
const wheel = () => `<svg class="wheel" viewBox="0 0 320 320" aria-hidden="true">${levels.map((level, i) => { const r = 50 + (i / 60) * 16.6, t = (i % 60) / 60 * 2 * Math.PI - Math.PI / 2; return `<circle cx="${(160 + r * Math.cos(t)).toFixed(1)}" cy="${(160 + r * Math.sin(t)).toFixed(1)}" r="${(Math.min(2 * Math.PI * r / 60, 16.6) * .42).toFixed(1)}" fill="${COLORS[level]}"/>`; }).join("")}</svg>`;

function born() {
  const { pillars, paragraphs } = year.natal, keys = ["hour", "day", "month", "year"], known = keys.filter((key) => pillars[key]);
  const all = known.flatMap((key) => [STEM[pillars[key].stem][2], BRANCH[pillars[key].branch][2]]);
  const five = Object.entries(ELEMENT).map(([key, name]) => [key, name, all.filter((one) => one === key).length]).filter(([, , n]) => n);
  return `<section class="see" id="born"><h2 class="title">타고난 사주</h2><div class="pillars">${keys.map((key) => `<div><small>${PLACE[key]}</small>${pillars[key] ? glyph(STEM[pillars[key].stem]) + glyph(BRANCH[pillars[key].branch]) : `<span class="note">모름</span>`}</div>`).join("")}</div>
    <div class="five">${five.map(([key, name, n]) => `<span class="${key}" style="--n:${n}">${name} ${n}</span>`).join("")}</div>${paragraphs.map((p) => `<div>${told(p)}</div>`).join("")}</section>`;
}
function decade() {
  const { period, paragraphs } = year.daeun;
  const bar = period ? `<div aria-hidden="true"><div class="ten">${Array.from({ length: 10 }, (_, k) => `<i class="${period.startYear + k === 2027 ? "now" : period.startYear + k < 2027 ? "gone" : ""}"></i>`).join("")}</div><p class="ends"><span>${period.startYear}년</span><span>${period.endYear}년</span></p></div><p class="note">2027년은 10년 가운데 ${["첫", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열"][2027 - period.startYear]}째 해예요.</p>` : "";
  return `<section class="see white"><h2 class="title">지금 지나는 10년</h2>${bar}${paragraphs.map(told).join("")}</section>`;
}
function theme() {
  const [sky, earth, ...more] = year.theme.paragraphs, heads = [["올해 하늘의 글자", STEM.jeong], ["올해 땅의 글자", BRANCH.mi]];
  const letter = (p, [name, mark]) => `<div class="letter see">${glyph(mark)}<p class="name">${name}</p>${told(p)}</div>`;
  const meet = (m) => { const [key, part] = m.natalPosition.split("_"), mine = (part === "stem" ? STEM : BRANCH)[year.natal.pillars[key][part]], ours = part === "stem" ? STEM.jeong : BRANCH.mi, joined = m.kind.includes("hap");
    return `<div class="letter see"><div class="pair">${glyph(ours)}<svg viewBox="0 0 56 40" aria-hidden="true"><path d="${joined ? "M4 20H52" : "M4 20H20M36 20H52M24 10L32 30"}" stroke="#ffd27a" stroke-width="4" stroke-linecap="round" fill="none"/></svg>${glyph(mine)}</div><p class="name">올해와 ${PLACE[key]}</p>${told(m.text)}</div>`; };
  return `<section class="dark"><p class="name">2027년 정미년</p><h2 class="hero">${text(year.theme.title)}</h2>${letter(sky, heads[0])}${letter(earth, heads[1])}${more.map((p) => `<div class="letter see">${told(p)}</div>`).join("")}${year.theme.meetings.map(meet).join("")}</section>`;
}
function topics() {
  return `<section id="topics"><h2 class="title">일, 돈, 관계, 몸과 마음</h2>${year.topics.map(({ topic, paragraphs, notableMonths }) => {
    const kinds = Object.fromEntries(notableMonths.map((month) => [at12(month), month.kind]));
    return `<article class="topic see"><h3 class="name">${TOPIC[topic]}</h3>${paragraphs.map(told).join("")}<div class="year12" aria-hidden="true">${year.months.map((month, m) => `<span class="${kinds[m] ? `${kinds[m]} hit` : ""}">${utc(month.start).getUTCMonth() + 1}</span>`).join("")}</div>${notableMonths.map((month) => `<div class="when ${month.kind}"><p class="name">${(topic === "rest" ? REST : KIND)[month.kind]}, ${span(month)}</p>${month.text ? `<p class="rest">${text(month.text)}</p>` : ""}</div>`).join("")}</article>`; }).join("")}</section>`;
}
const STAR = new Set([best?.date, ...LABELS.flatMap((label) => label.dates ?? [])]);
function months() {
  return `<section class="white" id="months"><h2 class="title">열두 달</h2><p class="note">달을 누르면 그달 이야기가 나와요. 위에 있을수록 힘이 붙는 달이에요.</p>
    <div class="wave see" role="group" aria-label="달 고르기">${year.months.map((month, m) => `<button class="${month.flow}" data-m="${m}" aria-label="${span(month)}, ${FLOW[month.flow]}"><i style="--y:${{ good: 8, neutral: 52, caution: 96 }[month.flow]}px"></i>${utc(month.start).getUTCMonth() + 1}</button>`).join("")}</div><div class="month" aria-live="polite"></div></section>`;
}
function openMonth(m) {
  const month = year.months[m], first = indexOf(month.start), days = year.calendar.days.slice(first, indexOf(month.end) + 1);
  document.querySelectorAll(".wave button").forEach((button, i) => button.setAttribute("aria-pressed", i === m));
  document.querySelector(".month").innerHTML = `<div class="change"><div class="head"><h3 class="title">${span(month)}</h3><span class="pill ${month.flow}">${FLOW[month.flow]}</span></div></div><div class="change">${told(month.text)}${month.meeting ? `<p class="note">${text(month.meeting.text)}</p>` : ""}</div>
    <div class="days" aria-hidden="true">${[..."일월화수목금토"].map((d) => `<small style="text-align:center">${d}</small>`).join("")}${"<b></b>".repeat(utc(month.start).getUTCDay())}${days.map(({ date, luckLevel }) => `<span class="${luckLevel} d ${STAR.has(date) ? "star" : ""}">${utc(date).getUTCDate()}</span>`).join("")}</div>
    <div class="turn"><button data-m="${m - 1}" ${m ? "" : "disabled"}>이전 달</button><button data-m="${m + 1}" ${m < 11 ? "" : "disabled"}>다음 달</button></div>`;
}
function calendar() {
  const { counts } = year.calendar, rows = {};
  year.calendar.days.forEach(({ date, luckLevel }) => (rows[date.slice(0, 7)] ??= []).push(`<i class="${luckLevel}" style="grid-column:${utc(date).getUTCDate() + 1}"></i>`));
  const chip = (key, name) => `<button data-level="${key}" aria-pressed="false">${name} ${counts[{ very_good: "veryGood" }[key] ?? key]}일</button>`;
  return `<section class="see" id="calendar"><h2 class="title">한 해를 한눈에</h2>${told(year.calendar.text)}<div class="chips">${chip("very_good", "아주 잘 풀림")}${chip("good", "잘 풀림")}${chip("neutral", "무난")}${chip("caution", "조심")}</div><div class="quilt" aria-hidden="true">${Object.entries(rows).map(([key, cells]) => `<p><small>${Number(key.slice(5))}월</small>${cells.map((cell, k) => cell.replace('style="', 'style="grid-row:1;')).join("")}</p>`).join("")}</div></section>`;
}
function special() {
  const page = (date) => `<span class="leafdate"><small>${utc(date).getUTCMonth() + 1}월</small><b>${utc(date).getUTCDate()}</b></span>`;
  return `<section class="white" id="days"><h2 class="title">${report.name}의 특별한 날</h2>
    <article class="tag gold see">${page(best.date)}<div class="head"><p class="name">2027년에 가장 좋은 날</p><p>${weekday(best.date)}</p></div><p class="rest">${text(best.text)}</p></article>
    <article class="tag gold see">${page(trip.start)}<div class="head"><p class="name">여행 가기 좋은 날</p><p>${span(trip)}, ${DIRECTION[trip.direction][0]}</p></div><p class="rest">${text(trip.text)}</p></article>
    ${LABELS.map((label) => `<article class="tag see" style="--ground:${GROUND[label.family]}">${icon(label, 84, 110)}<div class="head"><p class="name">${label.name}</p><p>${HOWMANY(label)}, 약 ${label.oneIn}명 중 1명</p></div><p class="rest">이 이름표의 풀이가 놓이는 자리예요. 두세 문장입니다.</p>${label.whole ? "" : `<div class="dates">${(label.dates ?? label.range).map((date) => `<span>${md(date)}</span>`).join(label.range ? "~" : "")}</div>`}</article>`).join("")}</section>`;
}
const close = () => `<section class="dark see"><h2 class="title">같은 2027년을 만나는 사람</h2>${year.rarity ? `<p class="hero">${people(year.rarity.oneIn)}</p><p class="note">${text(year.rarity.text)}</p>` : ""}<div>${told(year.wrap)}</div></section>`;

document.body.innerHTML = `<main><section class="dark"><h1 class="hero">${report.name}의 2027년</h1>${wheel()}<div>${told(year.headline)}</div><button class="link" onclick="location.href='story.html'+location.search">첫 이야기 다시 보기</button></section>
  <nav class="strip" data-scroll aria-label="항목">${[["born", "한 해"], ["topics", "주제"], ["months", "열두 달"], ["calendar", "달력"], ["days", "특별한 날"]].map(([id, name]) => `<a href="#${id}">${name}</a>`).join("")}</nav>
  ${born()}${decade()}${theme()}${topics()}${months()}${calendar()}${special()}${close()}</main>`;
openMonth(0);
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-m]"), chip = event.target.closest("[data-level]");
  if (button) openMonth(Number(button.dataset.m));
  if (chip) {
    const on = chip.getAttribute("aria-pressed") !== "true", quilt = document.querySelector(".quilt");
    document.querySelectorAll("[data-level]").forEach((one) => one.setAttribute("aria-pressed", on && one === chip));
    quilt.classList.toggle("only", on);
    quilt.querySelectorAll("i").forEach((day) => day.classList.toggle("lit", day.classList.contains(chip.dataset.level)));
  }
});
const seen = new IntersectionObserver((found) => found.forEach(({ isIntersecting, target }) => { if (isIntersecting) { target.classList.add("seen"); seen.unobserve(target); } }), { rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".see").forEach((part) => (query.has("still") ? part.classList.add("seen") : seen.observe(part)));
const place = new IntersectionObserver((found) => found.forEach(({ isIntersecting, target }) => { if (isIntersecting) document.querySelectorAll(".strip a").forEach((a) => a.classList.toggle("now", a.hash === `#${target.id}`)); }), { rootMargin: "-20% 0px -70% 0px" });
document.querySelectorAll("section[id]").forEach((part) => place.observe(part));
