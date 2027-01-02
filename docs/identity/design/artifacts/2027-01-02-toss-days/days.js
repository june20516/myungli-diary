// 특별한 날 하나의 네 안과, 모아 보는 판의 두 안. ?who=me|mom|earth|july|november|no-good-left & item=0~|all & plan=board|row|list|mini & today= & tags=0~4
import { boardOf, filledRows, monthsFrom, runsOf, touches } from "../../web/toss/board/board.js";
import { PROPS, propOf } from "../2026-12-30-toss-story/draw.js";
import { at, day, head, monthOf, picture, query, text, weekday, when } from "../2026-12-30-toss-body/parts.js";

const IMG = "../../web/toss/story/img/";
const who = query.get("who") ?? "me", plan = query.get("plan") ?? "board";
const { newYear: report } = await fetch(`/server/api/examples/new-year-report-${who}.json`).then((r) => r.json());
const from = report.calendar.countsFrom ?? report.start, today = query.get("today") ?? from;
const tags = (report.tags ?? []).slice(0, Number(query.get("tags") ?? 4));
const cautions = report.months.filter(({ flow }) => flow === "caution");
const GROUNDS = ["--violet", "--sun", "--mint", "--night"];
const onOf = (ground) => (["--sun", "--mint"].includes(ground) ? "var(--ink)" : "#fff");
const { best, trip, promise } = report.specialDays;
const SHEEP = ["friends", "cheer", "look", "walk"];

// writing이 정한 새 이름과 할 일 한 문장(#2118). 견본 응답에는 아직 앞 이름이 들어 있다
const COPY = {
  jaeseong_day: ["돈 이야기 꺼내기 좋은 날", "받을 돈이나 함께 낼 돈이 있다면 이날 말해 보세요."], gwanseong_day: ["맡은 일 마무리하기 좋은 날", "하기로 한 일을 이날 끝내고, 다 됐다고 알려 주세요."],
  inseong_day: ["모르는 것 물어보기 좋은 날", "혼자 고민하던 것을 잘 아는 사람에게 물어보세요."], samhap: ["여럿이 모이기 좋은 날", "식사든 소풍이든, 여럿이 모이는 일을 이날로 잡아 보세요."],
  gwiin_year: ["귀인에게 부탁하기 좋은 해", "어려운 일이 생기면 믿을 만한 사람에게 먼저 말해 보세요."], dohwa: ["차려입고 나서기 좋은 날", "아끼느라 못 입던 옷을 꺼내 입고 사진도 한 장 남겨 보세요."],
  hwagae: ["조용히 몰두하기 좋은 날", "글, 그림, 공부 가운데 하나를 골라 조용한 자리에서 해 보세요."], good_days_run: ["미룬 일 몰아서 하기 좋은 며칠", "옷장 정리든 밀린 책이든, 하나를 골라 이 며칠에 끝내 보세요."],
  good_months_run: ["새로운 것 시작하기 좋은 때", "운동이든 악기든, 몇 달은 해야 느는 것을 시작해 보세요."], cheonsa: ["미안했던 일 풀기 좋은 날", "늦은 사과라도 이날 짧게 전해 보세요."],
};
const timesOf = ({ period, allPeriods, allDates }) => allPeriods ?? (period ? [period] : runsOf(allDates ?? []));
const daysIn = ({ start, end }) => (at(end) - at(start)) / 86400000 + 1;
/** 날이 많을 때의 묶음말: 모두 22일, 이틀씩 6번 */
function countOf(runs) {
  const lengths = new Set(runs.map(daysIn));
  const [length] = lengths;
  if (lengths.size === 1 && length > 1) return `${length === 2 ? "이틀" : `${length}일`}씩 ${runs.length}번`;
  return `모두 ${runs.reduce((sum, run) => sum + daysIn(run), 0)}일`;
}
if (query.has("many")) Object.assign(tags[0], { allDates: report.calendar.days.filter((_, i) => i % 7 === 2).map((one) => one.date).slice(0, 51) });
if (query.has("long")) Object.assign(tags[1], { allDates: undefined, count: { unit: "day", value: 59 }, allPeriods: [["2027-02-10", "2027-04-09"], ["2027-04-11", "2027-06-08"], ["2027-06-10", "2027-08-07"], ["2027-10-09", "2027-12-06"]].map(([start, end]) => ({ start, end })) });
const kinds = [
  best && { id: "best", title: "2027년에 가장 좋은 날", todo: "꼭 잘됐으면 하는 일 하나를 이날로 잡아 보세요.", prop: PROPS.best, sheep: "star", runs: [{ start: best.date, end: best.date }], text: best.text, note: best.note },
  trip && { id: "trip", title: "여행 가기 좋은 날", todo: "사는 지역보다 북쪽에 있는, 강이나 바다가 보이는 숙소를 찾아보세요.", prop: PROPS.trip, sheep: "trip", runs: [trip], text: trip.text, note: trip.note },
  ...tags.map((tag, i) => ({ id: `tag-${i}`, title: COPY[tag.kind]?.[0] ?? text(tag.title), todo: COPY[tag.kind]?.[1], months: tag.count?.unit === "month" ? tag.count.value : 0, prop: propOf(tag), sheep: SHEEP[i], ground: GROUNDS[i], runs: timesOf(tag), whole: !tag.count, text: tag.text, note: tag.note })),
  promise && { id: "promise", title: "중요한 약속 잡기 좋은 날", todo: "어려운 부탁이나 화해, 중요한 의논이 있다면 이날 만나서 이야기해 보세요.", prop: PROPS.promise, sheep: "note", line: true, runs: runsOf(promise.dates), text: promise.text, note: promise.note },
].filter(Boolean);

const color = ({ ground, line }) => (ground ? `style="--ground:var(${ground});--on:${onOf(ground)}"` : line ? `style="--ground:var(--ink)"` : "");
const look = ({ ground, line }) => (ground || line ? "" : "film");
const monthName = ({ month, year }) => `<p class="month">${when(year, () => `<small>${year}년</small>`)}${month}월</p>`;
const state = (run) => `${run.end < today ? " past" : ""}${touches(run, cautions) ? " care" : ""}`;

// 안 1: 달 칸 판. 날짜가 곧 그림이다
const TAIL = { from: "부터", to: "까지", through: "내내" };
const week = ({ weekdays, length }) => `<small>${weekdays.map(({ name, weekend }) => (weekend ? `<b>${name}</b>` : name)).join(length > 2 ? "~" : " ")}</small>`;
const date = (kind) => (piece) => `<span class="date ${piece.shape} ${look(kind)}${state(piece)}">${piece.shape === "whole" ? `${piece.days}${week(piece)}` : `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}`}${when(piece.shape !== "through" && touches(piece, cautions), () => '<span class="less">가볍게</span>')}</span>`;
function board(kind) {
  return `<div class="board" ${color(kind)}>${filledRows(boardOf(from, [kind])).map((month) => `<div class="${month.pieces.length ? "" : "empty"}${month.gone ? " gone" : ""}">${monthName(month)}<div class="dates">${month.pieces.map(date(kind)).join("")}</div></div>`).join("")}</div>`;
}
// 안 2: 달마다 한 줄. 가로가 1일에서 31일
function rows(kind) {
  const months = boardOf(from, [kind]);
  const place = (piece, key) => { const a = piece.shape === "whole" || piece.shape === "from" ? Number(piece.start.slice(8)) : 1, b = piece.shape === "whole" || piece.shape === "to" ? Number(piece.end.slice(8)) : 31; return `left:${((a - 1) / 31) * 100}%;width:${((b - a + 1) / 31) * 100}%`; };
  return `<div class="rows" ${color(kind)}>${months.map((month) => `<div>${monthName(month)}<div class="track">${month.pieces.map((piece) => `<i class="${look(kind)}${state(piece)}" style="${place(piece)}"><b>${piece.days ?? ""}</b></i>`).join("")}</div></div>`).join("")}</div>`;
}
// 안 3: 글 목록. 달마다 날짜를 크게 적는다
function list(kind) {
  return `<div class="written">${boardOf(from, [kind]).filter(({ pieces }) => pieces.length).map((month) => `<p><span>${month.key > "2028" ? "2028년 " : ""}${month.month}월</span><span>${month.pieces.map(({ days, weekdays, shape }) => (shape === "through" ? "내내" : `${days}일(${weekdays.map(({ name }) => name).join(", ")})${TAIL[shape] ?? ""}`)).join(", ")}</span></p>`).join("")}</div>`;
}
// 안 4: 작은 달력 열두 장
function mini(kind) {
  const days = new Map(report.calendar.days.map(({ date: iso }) => [iso, kind.runs.some(({ start, end }) => start <= iso && iso <= end)]));
  return `<div class="board minis" ${color(kind)}>${monthsFrom(from, kind.runs).map((month) => {
    const first = at(`${month.key}-01`), count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return `<div>${monthName(month)}<div class="seven">${"<b></b>".repeat(first.getUTCDay())}${Array.from({ length: count }, (_, i) => `<i class="${days.get(`${month.key}-${String(i + 1).padStart(2, "0")}`) ? "on" : ""}">${i + 1}</i>`).join("")}</div></div>`;
  }).join("")}</div>`;
}
// 안 5: 열두 달 한 줄에 선을 세우고 아래에 날짜를 적는다
function strip(kind) {
  const line = ({ start, end }, key) => { const a = start < key ? 1 : Number(start.slice(8)), b = end > `${key}-31` ? 31 : Number(end.slice(8)); return `left:${((a - 1) / 31) * 100}%;width:max(3px,${((b - a + 1) / 31) * 100}%)`; };
  return `<div class="strip12" ${color(kind)}>${boardOf(from, [kind]).map((month) => `<div><div class="slot">${month.pieces.map((piece) => `<i style="${line(piece, month.key)}"></i>`).join("")}</div>${month.month}</div>`).join("")}</div>${list(kind)}`;
}
const PLANS = { board, row: rows, list, mini, strip };

const coming = ({ runs, whole }) => (whole ? undefined : runs.find(({ end }) => end >= today));
function nextDay(kind) {
  const run = coming(kind);
  if (!run) return "";
  const left = (at(run.start) - at(today)) / 86400000, rest = left > 0 ? `${kind.runs.length === 1 && run.start !== run.end ? "시작까지 " : ""}${left}일 남았어요` : "오늘이에요";
  return `<p class="next-day">${kind.runs.length === 1 ? rest : `<span>가장 가까운 날은 ${day(run.start)} ${weekday(run.start)}이에요.</span> <span>${rest}</span>`}</p>`;
}
/** 때가 하나면 수 대신 그 날짜를 적는다. 이레까지는 요일을 붙이고, 길이는 날짜 뒤에 온다 */
function whenOf({ runs, whole, months }, brief = false) {
  if (whole) return "한 해 내내";
  if (runs.length > 1) return countOf(runs);
  const [{ start, end }] = runs, length = daysIn(runs[0]);
  const named = (iso, words = day(iso)) => (brief || length > 7 ? words : `${words} ${weekday(iso)}`);
  if (start === end) return named(start);
  const last = monthOf(start) === monthOf(end) ? `${at(end).getUTCDate()}일` : day(end);
  return `${named(start)} ~ ${named(end, last)}${brief ? "" : `, ${months ? `${months}개월` : `${length}일`}`}`;
}
const careMonths = (runs) => cautions.filter((month) => runs.some((run) => touches(run, [month]))).map(({ start, end }) => `${day(start)} ~ ${day(end)}`).join(", ");
const careKey = (kind) => when(!kind.whole && kind.runs.some((run) => touches(run, cautions)), () => `<p class="small">'가볍게'가 붙은 날은 조심할 때(${careMonths(kind.runs)})와 겹쳐요. 좋은 날이지만 일을 크게 벌이지는 마세요.</p>`);
function item(kind) {
  const lead = kind.text.segments.slice(0, kind.text.leadCount).map((one) => one.text).join("").trim();
  const rest = kind.text.segments.slice(kind.text.leadCount).map((one) => one.text).join("").trim();
  return `<section id="${kind.id}">${head(`<h3 class="big">${kind.title}</h3><p class="name">${whenOf(kind)}</p>`, picture({ kind: "chapter", sheep: kind.sheep, prop: kind.prop }), kind.ground)}
    <div class="text"><p class="first">${kind.todo ?? lead}</p>${when(!kind.whole, () => `<div class="when">${nextDay(kind)}${PLANS[plan](kind)}${when(plan === "board", () => careKey(kind))}</div>`)}${when(!query.has("short"), () => `<p class="rest">${kind.todo ? lead : ""} ${rest}</p>`)}</div></section>`;
}

/** 모아 보는 곳에서는 되풀이되는 "좋은 날"을 아래의 작은 줄로 내린다 */
const shortName = (title) => title.replace(/(기) 좋은 \S+$/, "$1");
const pin = (kind) => `<i class="pin ${look(kind)} ${kind.line ? "line" : ""}" ${kind.line ? "" : color(kind)}><img src="${IMG}${kind.prop}.webp" alt=""></i>`;
const longDay = (iso) => `${iso.slice(0, 4)}년 ${at(iso).getUTCMonth() + 1}월 ${at(iso).getUTCDate()}일`;
function together() {
  const timed = kinds.filter(({ whole }) => !whole), byId = Object.fromEntries(kinds.map((kind) => [kind.id, kind]));
  const stop = (piece) => {
    const own = piece.ids.map((id) => byId[id]), long = piece.shape !== "whole";
    const words = long ? `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}` : `${piece.days}${piece.length === 1 ? week(piece) : `<span class="span-days">${week(piece)}</span>`}`;
    return `<p class="stop${long ? ` long ${piece.shape}` : ""}${piece.ids.includes("best") ? " one" : ""}${piece.end < today ? " past" : ""}" ${long ? color(own[0]) : ""}><span>${words}</span>${own.map(pin).join("")}</p>`;
  };
  return `<section id="all"><div class="film together"><h2 class="big">내 2027년의 특별한 날</h2><p class="small">${longDay(report.start)} ~ ${longDay(report.end)}<br>이름을 누르면 풀이로 가요.</p>
    <div class="days-list">${kinds.map((kind) => `<a href="#${kind.id}">${pin(kind)}<span>${shortName(kind.title)}<small>${/기 좋은 \S+$/.test(kind.title) ? `<span>${kind.title.split(" ").slice(-2).join(" ")},</span>` : ""}<span>${whenOf(kind, true)}</span></small></span></a>`).join("")}</div>
    <div class="board">${kinds.filter(({ whole }) => whole).map((kind) => `<p class="always">${pin(kind)}한 해 내내 ${kind.title}</p>`).join("")}${boardOf(from, timed).map((month) => `<div class="${month.pieces.length ? "" : "empty"}${month.gone ? " gone" : ""}">${monthName(month)}<div class="stops">${month.pieces.map(stop).join("") || when(!month.gone, () => '<span class="none">없음</span>')}</div></div>`).join("")}</div></div></section>`;
}

const which = query.get("item") ?? "all";
document.body.innerHTML = `<main class="report">${which === "all" ? together() : which === "every" ? together() + kinds.map(item).join("") : item(kinds.find(({ id }) => id === which))}</main>`;
document.body.dataset.ready = "";
