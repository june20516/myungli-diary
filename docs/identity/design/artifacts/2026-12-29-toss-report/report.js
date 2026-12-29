// 리포트 시안. server 견본 응답(report-me.json, report-mom.json)을 그대로 그린다.
// ?who=me|mom, ?state=(빈 값)|part-empty|loading|load-failed|refunded|gone, ?today=2027-07-10 이면 그날의 달이 펼쳐진다.
const STEM = { gap: "甲갑wood", eul: "乙을wood", byeong: "丙병fire", jeong: "丁정fire", mu: "戊무earth", gi: "己기earth", gyeong: "庚경metal", sin: "辛신metal", im: "壬임water", gye: "癸계water" };
const BRANCH = { ja: "子자water", chuk: "丑축earth", in: "寅인wood", myo: "卯묘wood", jin: "辰진earth", sa: "巳사fire", o: "午오fire", mi: "未미earth", shin: "申신metal", yu: "酉유metal", sul: "戌술earth", hae: "亥해water" };
const LEVEL = { very_good: "a", good: "b", neutral: "c", caution: "d" };
const TOPIC = { work: "일", money: "돈", people: "관계", rest: "몸과 마음" };
const KIND = { good: "좋은 달", busy: "챙길 것이 많은 달", caution: "조심할 달" };
const REST_KIND = { good: "몸이 가벼운 달", busy: "머리가 바쁜 달", caution: "몸을 아끼면 좋은 달" };
const FLOW = { good: "좋음", neutral: "보통", caution: "조심" };
const DIRECTION = { n: "북쪽", e: "동쪽", s: "남쪽", w: "서쪽", sw: "남서쪽" };

const text = (rendered) => rendered.segments.map((segment) => segment.text).join("");
const read = (rendered) => `<p class="read">${text(rendered)}</p>`;
const readable = (pillar) => STEM[pillar.stem][1] + BRANCH[pillar.branch][1];
const at = (iso) => new Date(`${iso}T00:00:00Z`);
const day = (iso) => `${at(iso).getUTCMonth() + 1}월 ${at(iso).getUTCDate()}일`;
const dated = (iso) => `${day(iso)} ${"일월화수목금토"[at(iso).getUTCDay()]}요일`;
const range = ({ start, end }) => `${day(start)} ~ ${day(end)}`;
const section = (id, title, content) => `<section id="${id}" class="part"><h2 class="title">${title}</h2>${content}</section>`;

const chip = (code) => `<span class="chip ${code.slice(2)}"><b lang="ko-Hani">${code[0]}</b>${code[1]}</span>`;
function pillars(natal) {
  const columns = [["hour", "태어난 시간"], ["day", "태어난 날"], ["month", "태어난 달"], ["year", "태어난 해"]];
  return `<div class="pillars">${columns.map(([key, name]) => {
    const pillar = natal.pillars[key];
    return `<div><span class="pillar-name">${name}</span>${pillar ? chip(STEM[pillar.stem]) + chip(BRANCH[pillar.branch]) : `<span class="chip none">시간을<br>몰라요</span>`}</div>`;
  }).join("")}</div>`;
}

const notable = (topic) => (month) => `<div class="notable ${month.kind}"><p class="label">${(topic === "rest" ? REST_KIND : KIND)[month.kind]}</p><p class="when">${range(month)}</p>${when(month.text, month.text && `<p class="read-s">${text(month.text)}</p>`)}</div>`;
const topics = (list) => list.map(({ topic, paragraphs, notableMonths }) => `<article class="topic"><h3 class="subtitle">${TOPIC[topic]}</h3>${paragraphs.map(read).join("")}${notableMonths.map(notable(topic)).join("")}</article>`).join("");

// 고르지 않은 모습. ?meet=line|box로 견줄 때만 쓰므로 toss.css에 두지 않는다
const MEETING_COMPARE = {
  line: ".meeting{font:400 .9375rem/1.6 'Gowun Dodum',sans-serif;letter-spacing:0;border-top:1px solid var(--color-line);padding-top:12px}",
  box: ".meeting{background:var(--color-status-bg);color:inherit;border-radius:12px;padding:12px 16px!important;margin-bottom:20px}",
}[query.get("meet")];
if (MEETING_COMPARE) document.head.insertAdjacentHTML("beforeend", `<style>${MEETING_COMPARE}</style>`);
const meeting = (month) => when(month.meeting, month.meeting && `<p class="meeting">${text(month.meeting.text)}</p>`);

function months(list) {
  const today = query.get("today") ?? list[0].start;
  const opened = list.findIndex((month) => month.start <= today && today <= month.end);
  return `<div class="month-list">${list.map((month, i) => `<details ${when(query.has("all") || i === Math.max(opened, 0), "open")}><summary><span><span class="subtitle">${range(month)}</span><span class="note">${readable(month.pillar)}월</span></span><span class="flow ${month.flow}">${FLOW[month.flow]}</span></summary>${read(month.text)}${meeting(month)}</details>`).join("")}</div>`;
}

function calendar({ counts, days, text: words }) {
  const byMonth = Map.groupBy(days, ({ date }) => date.slice(0, 7));
  const grid = ([key, list]) => {
    const blank = "<i></i>".repeat(at(list[0].date).getUTCDay());
    return `<div class="grid"><p class="label">${key.startsWith("2028") ? "2028년 " : ""}${+key.slice(5)}월</p><div class="days">${blank}${list.map(({ date, luckLevel }) => `<span class="lv-${LEVEL[luckLevel]}">${+date.slice(8)}</span>`).join("")}</div></div>`;
  };
  const legend = [["a", "아주 잘 풀리는 날", counts.veryGood], ["b", "잘 풀리는 날", counts.good], ["c", "무난한 날", counts.neutral], ["d", "조심할 날", counts.caution]];
  return `${read(words)}<ul class="legend">${legend.map(([level, name, count]) => `<li><i class="lv-${level}"></i>${name} <b>${count}일</b></li>`).join("")}</ul><div class="year">${[...byMonth].map(grid).join("")}</div>`;
}

function special({ best, trip, promise, sameName }) {
  const item = (title, date, words) => `<article class="special"><h3 class="label">${title}</h3><div class="display">${date}</div><p class="read-s">${text(words)}</p></article>`;
  return [
    best && item("올해 가장 좋은 날", dated(best.date), best.text),
    trip && item("여행 가기 좋은 기간", `${range(trip)}, ${DIRECTION[trip.direction]}`, trip.text),
    promise && item("중요한 약속을 잡기 좋은 날", `<ul class="dates">${promise.dates.map((date) => `<li>${day(date)}</li>`).join("")}</ul>`, promise.text),
    sameName && item("정미년 정미월 정미일, 180년 만에 세 번 겹치는 날", dated(sameName.date), sameName.text),
  ].filter(Boolean).join("");
}

const problem = (body, button) => `${nav}<main class="page"><p class="read">${body}</p></main><div class="dock">${button}</div>`;
const LIST = `<button class="btn fill">내 리포트로 가기</button>`;

function report({ name, number, newYear }) {
  if (is("part-empty")) { newYear.specialDays = {}; newYear.theme.meetings = []; delete newYear.rarity; }
  const { headline, natal, daeun, theme, topics: four, months: twelve, calendar: year, specialDays, rarity, wrap } = newYear;
  const hasSpecial = Object.keys(specialDays).length > 0;
  const levels = year.days.map(({ luckLevel }) => LEVEL[luckLevel]).join("");
  const strip = [["year", "한 해"], ["topics", "주제"], ["months", "열두 달"], ["calendar", "달력"], hasSpecial && ["special", "특별한 날"]].filter(Boolean);
  return `${nav}<main class="report"><header class="cover"><h1 class="hero">${name}의 2027년</h1>${wheel(levels)}
    <p class="note" style="margin-top:12px">점 하나가 하루예요. 밝은 금빛일수록 잘 풀리고, 어두운 점은 조심할 날이에요.</p>
    <p class="read lead">${text(headline)}</p><p class="note">2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요.</p><button class="btn line">내려받기와 공유</button></header>
    <nav class="strip" data-scroll aria-label="항목">${strip.map(([id, label], i) => `<a href="#${id}" ${when(!i, 'aria-current="true"')}>${label}</a>`).join("")}</nav>
    ${section("year", "타고난 사주", pillars(natal) + natal.paragraphs.map(read).join(""))}
    ${section("decade", "지금 지나는 10년", when(daeun.period, daeun.period && `<p class="label soft">${daeun.period.startYear}년 ~ ${daeun.period.endYear}년, ${readable(daeun.period.pillar)} 대운</p>`) + daeun.paragraphs.map(read).join(""))}
    <section class="part"><h2 class="label soft">10년 만에 돌아온</h2><p class="hero">${text(theme.title)}</p>${theme.paragraphs.map(read).join("")}${theme.meetings.map((meeting) => read(meeting.text)).join("")}</section>
    ${section("topics", "일, 돈, 관계, 몸과 마음", topics(four))}
    ${section("months", "열두 달의 흐름", months(twelve) + `<button class="text-btn" id="all">열두 달 모두 펼치기</button>`)}
    ${section("calendar", "하루하루 달력", calendar(year))}
    ${when(hasSpecial, section("special", "특별한 날", special(specialDays)))}
    ${when(rarity, rarity && section("same", "같은 2027년을 만나는 사람", `<p class="display">${rarity.under ? `${rarity.oneIn.toLocaleString("ko")}명 중 1명도 안 돼요` : `약 ${rarity.oneIn.toLocaleString("ko")}명 중 1명`}</p><p class="note">${text(rarity.text)}</p>`))}
    <section class="part closing">${read(wrap)}<button class="btn fill">내려받기와 공유</button></section>
    <section class="part after"><p class="label">리포트 번호</p><p class="number">${number}</p><p class="note">문의와 환불 때 쓰는 번호예요.</p><button class="text-btn">복사</button>
      <p class="note">문의할 때 이 번호를 함께 알려 주세요.</p>${mail}<p class="note">2029년 2월 4일까지 보관해요. 그 뒤에도 보려면 내려받아 주세요.</p><button class="text-btn faint">이 리포트 지우기</button></section></main>`;
}

async function drawReport() {
  const failure = {
    loading: () => `${nav}<main class="report"><header class="cover"><h1 class="hero">엄마의 2027년</h1><div class="breathe">${wheel(PLAIN)}</div></header></main>`,
    "load-failed": () => problem("리포트를 불러오지 못했어요. 산 리포트는 그대로 있어요.", `<button class="btn fill">다시 불러오기</button>`),
    refunded: () => problem("환불한 리포트라 더는 열 수 없어요.", LIST),
    gone: () => problem("지웠거나 보관 기한이 지나 볼 수 없는 리포트예요.", LIST),
  }[state];
  document.body.innerHTML = failure ? failure() : report(await (await fetch(`report-${query.get("who") ?? "me"}.json`)).json());
  document.getElementById("all")?.addEventListener("click", ({ target }) => {
    const all = [...document.querySelectorAll(".month-list details")], open = all.some((item) => !item.open);
    all.forEach((item) => (item.open = open));
    target.textContent = open ? "열두 달 모두 접기" : "열두 달 모두 펼치기";
  });
}
if (document.body.dataset.first === "report") drawReport();
