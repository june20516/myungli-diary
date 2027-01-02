// 모아 보는 화면(AQ14): 할 일로 찾기, 달로 찾기, 조심할 때, 겹치는 날. 재료는 special.js가 준다. 문구는 writing이 정하기 전의 가안
import { at, day, query, text, weekday, when } from "../2026-12-30-toss-body/parts.js";

const MONTH_WIDTH = 12; // 표에서 달 칸의 너비(%)
const keyOf = (iso) => iso.slice(0, 7);
const dateOf = (iso) => at(iso).getUTCDate();
const monthLabel = (key) => `${Number(key.slice(5))}월`;
const isNextYear = (key) => key >= "2028";
const touching = (key, { start, end }) => keyOf(start) <= key && key <= keyOf(end);

export function overviewOf({ report, kinds, isLong, joinedOf, cautions, shared, eachDay, today, still, top, sticker, goReading, nearest, shortName, firstOf, dateText, exceptText, dayWithYear, inMonth, careTip }) {
  const left = (kind) => nearest(kind, Infinity).shown;
  const isOnce = (kind) => left(kind).length === 1;
  const timed = kinds.filter((kind) => !isLong(kind)), long = kinds.filter(isLong), limited = long.filter(({ whole }) => !whole);
  const once = timed.filter(isOnce), many = timed.filter((kind) => !isOnce(kind));
  const ordered = [...once, ...many, ...long];
  const from = report.calendar.countsFrom ?? report.start, since = from > today ? from : today; // 늦게 산 사람에게 지난 일을 적지 않는다
  const spells = cautions.filter(({ end }) => end >= since);
  const spellText = ({ start, end }) => `${day(start)}~${dayWithYear(end)}`;
  const datesKey = ({ runs }) => JSON.stringify(runs);
  const byMonth = (kind) => Map.groupBy(left(kind), ({ start }) => keyOf(start));

  /** 주말이 하루라도 든 때에만 요일을 붙인다. 이틀이면 둘 다 적는다 */
  function weekend(run) {
    const names = eachDay(run).map(({ start }) => weekday(start)[0]);
    const label = names.length > 2 ? `${names[0]}~${names.at(-1)}` : names.join(", ");
    return when(names.some((name) => "토일".includes(name)), () => `<small>(${label})</small>`);
  }
  const numbers = (runs) => runs.map((run, i) => `<span${when(run.start !== run.end, () => ' class="several"')}>${inMonth(run)}${weekend(run)}${i < runs.length - 1 ? "," : ""}</span>`).join(" ");

  // 할 일로 찾기: 이름마다 할 일과 날짜
  const marked = (label) => `<p class="date-marks"><span class="marked">${label}</span></p>`;
  function longDates(kind) {
    if (kind.whole) return marked("한 해 내내");
    const joined = joinedOf(left(kind));
    return joined ? `${marked(dateText(joined))}<p class="todo">${exceptText(joined)}</p>` : left(kind).map(dateText).map(marked).join("");
  }
  function monthlyDates(kind) {
    const months = [...byMonth(kind)], firstNext = months.find(([key]) => isNextYear(key))?.[0];
    return `<dl class="by-month">${months.map(([key, runs]) => `<div${when(key === firstNext, () => ' class="next-year"')}><dt>${when(isNextYear(key), () => "<small>2028년</small> ")}${monthLabel(key)}</dt><dd>${numbers(runs)}</dd></div>`).join("")}</dl>`;
  }
  const datesOf = (kind) => (isLong(kind) ? longDates(kind) : isOnce(kind) ? marked(dateText(left(kind)[0])) : monthlyDates(kind));
  const entry = (kind) => `<li>${sticker(kind)}<div><div class="name-row"><h4 class="name">${kind.title}</h4>${goReading(kind)}</div><p class="todo">${firstOf(kind)}</p>${datesOf(kind)}</div></li>`;
  const byNameHead = `<h3 class="big" id="by-name">할 일로 찾기</h3>${when(many.length, () => '<p class="todo">날이 여럿이면 요일은 토요일과 일요일이 든 날에만 적었어요.</p>')}`;

  // 달로 찾기: 줄은 달, 칸은 여러 번 오는 이름. 나머지는 그달의 줄 아래에 한 줄씩
  const columns = [...Map.groupBy(many, datesKey).values()]; // 날이 모두 같은 이름은 한 칸에
  /** 한 달에 날이 많은 이름에 넓은 칸을 준다 */
  const weightOf = ([kind]) => 3 + Math.min(4, Math.max(...[...byMonth(kind).values()].map((runs) => runs.reduce((sum, { start, end }) => sum + (start === end ? 1 : 2), 0))));
  const total = columns.map(weightOf).reduce((sum, one) => sum + one, 0);
  const cols = `<colgroup><col style="width:${MONTH_WIDTH}%">${columns.map((column) => `<col style="width:${((100 - MONTH_WIDTH) * weightOf(column)) / total}%">`).join("") || "<col>"}</colgroup>`;
  const keys = [...new Set([...timed, ...limited].flatMap(left).concat(spells).flatMap((run) => eachDay(run)).map(({ start }) => keyOf(start)))].filter((key) => key >= keyOf(since)).sort();
  /** 그달에 걸치는 만큼: 6일부터, 한 달 내내, 7일까지. 막대로 그리면 6일에 시작해도 달 전체로 읽힌다 */
  function partOf(key, { start, end }) {
    const startsHere = keyOf(start) === key, endsHere = keyOf(end) === key;
    if (startsHere && endsHere) return start === end ? `${dateOf(start)}일` : `${dateOf(start)}~${dateOf(end)}일`;
    return startsHere ? `${dateOf(start)}일부터` : endsHere ? `${dateOf(end)}일까지` : "한 달 내내";
  }
  function partsOf(key, runs) {
    const joined = joinedOf(runs);
    if (!joined) return runs.filter((run) => touching(key, run)).map((run) => partOf(key, run)).join(", ");
    const skipped = joined.except.filter((iso) => keyOf(iso) === key).map((iso) => `${dateOf(iso)}일`).join(", ");
    return when(touching(key, joined), () => `${when(skipped, () => `${skipped} 빼고 `)}${partOf(key, joined)}`);
  }
  const line = (kind, dates, look = "") => `<p class="of-month">${sticker(kind)}<span><b class="${look}">${dates}</b> ${shortName(kind.title)}</span></p>`;
  const linesOf = (key) => [
    ...once.filter((kind) => keyOf(left(kind)[0].start) === key).sort((a, b) => left(a)[0].start.localeCompare(left(b)[0].start)).map((kind) => line(kind, dateText(left(kind)[0]), "marked")),
    ...limited.map((kind) => [kind, partsOf(key, left(kind))]).filter(([, dates]) => dates).map(([kind, dates]) => line(kind, dates)),
    ...[spells.filter((run) => touching(key, run)).map((run) => partOf(key, run)).join(", ")].filter(Boolean).map((dates) => `<p class="of-month care"><span><b>${dates}</b> 조심할 때</span></p>`),
  ].join("");
  const cell = (column, key) => `<td data-name="${column.map(({ title }) => shortName(title)).join(", ")}">${numbers(byMonth(column[0]).get(key) ?? []) || '<span class="none">없음</span>'}</td>`;
  const width = Math.max(columns.length, 1) + 1;
  function row(key) {
    const lines = linesOf(key), yearLine = when(key === keys.find(isNextYear), () => `<tr class="next-year"><th colspan="${width}">2028년</th></tr>`);
    if (!columns.length) return `${yearLine}<tr><th>${monthLabel(key)}</th><td>${lines}</td></tr>`;
    return `${yearLine}<tr><th>${monthLabel(key)}</th>${columns.map((column) => cell(column, key)).join("")}</tr>${when(lines, () => `<tr class="month-also"><td></td><td colspan="${width - 1}">${lines}</td></tr>`)}`;
  }
  const headRow = when(columns.length, () => `<thead class="film"><tr><th>달</th>${columns.map((column) => `<th><p class="heads">${column.map(sticker).join("")}</p><span>${column.map(({ title }) => shortName(title)).join(",<br>")}</span></th>`).join("")}</tr></thead>`);
  const yearTable = (some) => `<div class="ledger year-table"><table>${cols}${headRow}<tbody>${some.map(row).join("")}</tbody></table></div>`;

  // 조심할 때: 언제와 무엇을. 글은 한눈에의 것을 그대로 쓴다. 한눈에가 없는 앞 리포트는 기간만
  function whatOf(spell) {
    const caution = query.has("old") ? undefined : report.glance?.caution;
    const own = [caution, ...(caution?.similar?.months ?? [])].find((one) => one && spell.start <= one.start && one.start <= spell.end);
    return own ? text(own.text) : "";
  }
  const care = () => when(spells.length, () => `<div id="care"><h3 class="big">조심할 때</h3>${spells.map((spell) => `<div class="care-plain"><p class="care-dates">${spellText(spell)}</p>${when(whatOf(spell), () => `<p class="todo">${whatOf(spell)}</p>`)}</div>`).join("")}<p class="todo">${careTip}</p></div>`);

  // 겹치는 날: 짝마다 그날 무엇을 할지. 늘 "하나만 고르세요"면 날이 모두 같은 두 이름이나 여행의 끝날에는 맞지 않는다
  const ONLY = { best: "가장 좋은 날의 일만", trip: "여행만" };
  const isSame = (some) => new Set(some.map(datesKey)).size === 1;
  const isInside = (inner, outer) => inner.runs.every((run) => outer.runs.some((one) => one.start <= run.start && run.end <= one.end));
  function ruleOf(some) {
    const [first, second] = some, singles = some.filter(isOnce);
    if (isSame(some) || (some.length === 2 && singles.length === 2 && (isInside(first, second) || isInside(second, first)))) return "이날은 함께 해도 돼요.";
    if (singles.length === 1) return `이날은 ${ONLY[singles[0].id] ?? "하루뿐인 일만"} 챙기고, 다른 일은 다른 날에 하세요.`;
    return singles.length ? "이날은 하나만 고르세요." : "이날은 하나만 하고, 다른 일은 겹치지 않는 날에 하세요.";
  }
  const pairs = [...Map.groupBy(shared, ({ ids }) => ids.join()).values()].map((pieces) => ({ pieces, some: pieces[0].ids.map((id) => kinds.find((kind) => kind.id === id)) }));
  const pair = ({ some, pieces }) => `<li><p class="props">${some.map(sticker).join("")}</p><div><p class="name">${some.map(({ title }) => `<span>${shortName(title)}</span>`).join(", ")}</p><p class="todo">${isSame(some) ? "날짜가 모두 같아요." : pieces.map(({ start }) => `<span>${dayWithYear(start)}</span>`).join(", ")}</p><p class="todo">${ruleOf(some)}</p></div></li>`;
  const overlaps = () => when(pairs.length, () => `<div class="overlaps"><h3 class="big">겹치는 날</h3><ul class="pairs">${pairs.map(pair).join("")}</ul></div>`);
  const notes = () => when(spells.length || pairs.length, () => `<div class="day-notes">${care()}${overlaps()}</div>`);

  const ways = () => `<nav class="ways"><a href="#by-name">할 일로 찾기</a><a href="#by-month">달로 찾기</a>${when(spells.length, () => `<a class="to-care" href="#care">조심할 때 <span>${spells.map(spellText).join(", ")}</span></a>`)}</nav>`;
  const together = () => `<section id="all">${top}<div class="text">${ways()}${byNameHead}<ul class="blocks">${ordered.map(entry).join("")}</ul><h3 class="big" id="by-month">달로 찾기</h3>${yearTable(keys)}${notes()}</div></section>`;
  /** 파일의 덩이. 표는 달마다 한 덩이이고, 머리 줄은 쪽의 첫 덩이에만 보인다(board.css의 :has) */
  const sheets = () => {
    const entries = ordered.map((kind, i) => `${when(!i, () => byNameHead)}<ul class="blocks">${entry(kind)}</ul>`);
    const months = keys.map((key, i) => when(!i, () => '<h3 class="big">달로 찾기</h3>') + yearTable([key]));
    return [top + entries[0], ...entries.slice(1), ...months, ...[care(), overlaps()].filter(Boolean).map((one) => `<div class="day-notes">${one}</div>`)].filter(Boolean);
  };
  return { together, sheets };
}
