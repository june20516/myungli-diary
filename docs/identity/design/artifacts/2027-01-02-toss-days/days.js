// 특별한 날 하나의 다섯 안과 모아 보는 판. ?who=me|mom|earth|july|november|no-good-left & item=tag-0~3|best|trip|promise|all|every & plan=board(고름)|row|list|mini|strip & today= & tags=0~4 & many & long
import { boardOf, monthsFrom } from "../../web/toss/board/board.js";
import { at, query, when } from "../2026-12-30-toss-body/parts.js";
import { TAIL, color, look, monthName, specialOf } from "./special.js";

const who = query.get("who") ?? "me", plan = query.get("plan") ?? "board";
const { newYear: report } = await fetch(`/server/api/examples/new-year-report-${who}.json`).then((r) => r.json());
const from = report.calendar.countsFrom ?? report.start;
const tags = (report.tags ?? []).slice(0, Number(query.get("tags") ?? 4));
report.tags = tags;
if (query.has("many")) Object.assign(tags[0], { allDates: report.calendar.days.filter((_, i) => i % 7 === 2).map((one) => one.date).slice(0, 51) });
if (query.has("long")) Object.assign(tags[1], { allDates: undefined, count: { unit: "day", value: 59 }, allPeriods: [["2027-02-10", "2027-04-09"], ["2027-04-11", "2027-06-08"], ["2027-06-10", "2027-08-07"], ["2027-10-09", "2027-12-06"]].map(([start, end]) => ({ start, end })) });
const { kinds, item, together, state } = specialOf(report, { today: query.get("today") ?? from });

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
const PLANS = { row: rows, list, mini, strip };
const drawn = (kind) => (PLANS[plan] ? item(kind, PLANS[plan], () => "") : item(kind));
const which = query.get("item") ?? "all";
document.body.innerHTML = `<main class="report">${which === "all" ? together(query.get("all") ?? "block") : which === "every" ? together() + kinds.map(drawn).join("") : drawn(kinds.find(({ id }) => id === which))}</main>`;
document.body.dataset.ready = "";
