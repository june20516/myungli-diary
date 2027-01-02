// 모아 보는 화면(AQ14): 할 일로 찾기, 조심할 때, 겹치는 날, 달로 찾기. 재료는 special.js가 준다. 문구는 writing이 정하기 전의 가안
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
    return `<dl class="month-flow">${[...byMonth(kind)].map(([key, runs]) => `<div><dt>${when(isNextYear(key), () => "2028년 ")}${monthLabel(key)}</dt><dd>${numbers(runs)}</dd></div>`).join("")}</dl>`;
  }
  const datesOf = (kind) => (isLong(kind) ? longDates(kind) : isOnce(kind) ? marked(dateText(left(kind)[0])) : monthlyDates(kind));
  const entry = (kind) => `<li id="dates-${kind.id}">${sticker(kind)}<div><h4 class="name">${kind.title}</h4><p class="todo">${firstOf(kind)} ${goReading(kind)}</p>${datesOf(kind)}</div></li>`;
  const byNameHead = `<h3 class="big" id="by-name">할 일로 찾기</h3>${when(many.length, () => '<p class="todo">날이 여럿이면 요일은 토요일과 일요일이 든 날에만 적었어요.</p>')}`;

  // 달로 찾기: 줄은 달, 칸은 여러 번 오는 이름. 나머지는 그달의 줄 아래에 한 줄씩
  const columns = [...Map.groupBy(many, datesKey).values()]; // 날이 모두 같은 이름은 한 칸에
  /** 한 달에 날이 많은 이름에 넓은 칸을 준다 */
  const weightOf = ([kind]) => 3 + Math.min(4, Math.max(...[...byMonth(kind).values()].map((runs) => runs.reduce((sum, { start, end }) => sum + (start === end ? 1 : 2), 0))));
  const total = columns.map(weightOf).reduce((sum, one) => sum + one, 0);
  const cols = `<colgroup><col style="width:${MONTH_WIDTH}%">${columns.map((column) => `<col style="width:${((100 - MONTH_WIDTH) * weightOf(column)) / total}%">`).join("") || "<col>"}</colgroup>`;
  const touched = [...new Set([...timed, ...limited].flatMap(left).concat(spells).flatMap((run) => eachDay(run)).map(({ start }) => keyOf(start)))].filter((key) => key >= keyOf(since)).sort();
  /** 첫 달부터 마지막 달까지. 일이 없는 달을 빼면 달이 빠진 것으로 보인다(AQ14-R9) */
  const nextMonth = (key) => new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5)), 1)).toISOString().slice(0, 7);
  const keys = touched.slice(0, 1);
  while (keys.length && keys.at(-1) < touched.at(-1)) keys.push(nextMonth(keys.at(-1)));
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
  const cell = (column, key) => `<td data-name="${column.map(({ title }) => shortName(title)).join(", ")}">${numbers(byMonth(column[0]).get(key) ?? []) || '<span class="sr">없음</span>'}</td>`;
  const width = Math.max(columns.length, 1) + 1;
  function row(key) {
    const lines = linesOf(key), yearLine = when(key === keys.find(isNextYear), () => `<tr class="next-year"><th colspan="${width}">2028년</th></tr>`);
    if (!touched.includes(key)) return `${yearLine}<tr><th>${monthLabel(key)}</th><td class="no-days" colspan="${width - 1}">없음</td></tr>`;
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

  // 겹치는 날: 안내 하나 아래에 그 안내를 따르는 짝을 모은다. 줄마다 적으면 같은 말이 되풀이된다(AQ14-R6)
  const MANY_OVERLAPS = 8; // 여기부터는 날짜 대신 횟수. 날짜는 위의 목록과 아래의 표에 있다
  const isSame = (some) => new Set(some.map(datesKey)).size === 1;
  const isInside = (inner, outer) => inner.runs.every((run) => outer.runs.some((one) => one.start <= run.start && run.end <= one.end));
  const RULES = { best: "이날은 가장 좋은 날의 일만 하세요. 나머지는 다른 날에 해도 늦지 않아요.", trip: "이날은 여행만 챙기세요. 다른 일까지 넣으면 여행이 바빠져요.", single: "하루뿐인 일을 이날 하세요. 나머지는 다른 날에도 할 수 있어요.", one: "하루뿐인 일이 겹쳤어요. 더 하고 싶은 것 하나만 고르세요.", together: "이날은 함께 해도 돼요." };
  const TOGETHER_TOO = "여러 번 오는 일끼리 겹친 날이에요. 조심할 때가 아니면 함께 해도 돼요.";
  const TIE = "하나만 고른다면 마음 가는 것부터 하세요. 남은 날수는 같아요.";
  const firstRule = (kind) => `하나만 고른다면 '${shortName(kind.title)}'부터 하세요. 남은 날수가 더 적어요.`;
  /** 한 번 오는 일이 낀 짝과 함께 하는 짝의 안내. 여러 번 오는 일끼리면 없음 */
  function ruleOf(some) {
    const [first, second] = some, singles = some.filter(isOnce);
    if (isSame(some) || (some.length === 2 && singles.length === 2 && (isInside(first, second) || isInside(second, first)))) return "together";
    if (singles.length === 1) return RULES[singles[0].id] ? singles[0].id : "single";
    return singles.length ? "one" : undefined;
  }
  /** 남은 날수. 나흘 이어지는 때는 나흘이다. 횟수로 세면 이튿날에도 할 수 있는 일을 먼저 하라고 한다(AQ14-R10) */
  const daysLeft = (kind) => kind.runs.flatMap(eachDay).filter(({ start }) => start >= today).length;
  /** 여러 번 오는 일끼리면 남은 날수가 적은 일부터 */
  function choiceOf(some) {
    const fewest = Math.min(...some.map(daysLeft)), firsts = some.filter((kind) => daysLeft(kind) === fewest);
    return firsts.length === 1 ? firstRule(firsts[0]) : TIE;
  }
  const pairs = [...Map.groupBy(shared, ({ ids }) => ids.join()).values()].map((pieces) => ({ pieces, some: pieces[0].ids.map((id) => kinds.find((kind) => kind.id === id)) }));
  const overlapDates = ({ some, pieces }) => (isSame(some) ? "날짜가 모두 같아요." : pieces.length >= MANY_OVERLAPS ? `모두 ${pieces.length}번` : pieces.map(({ start }) => `<span>${dayWithYear(start)}</span>`).join(", "));
  const pair = (one) => `<li><p class="props">${one.some.map(sticker).join("")}</p><div><p class="name">${one.some.map(({ title }) => `<span>${shortName(title)}</span>`).join(", ")}</p><p class="todo">${overlapDates(one)}</p></div></li>`;
  const ruled = (rule, some) => `<div class="overlap-rule"><p class="todo">${rule}</p><ul class="pairs">${some.map(pair).join("")}</ul></div>`;
  function overlaps() {
    const byRule = Map.groupBy(pairs, ({ some }) => ruleOf(some)), often = byRule.get(undefined) ?? [];
    const choices = [...Map.groupBy(often, ({ some }) => choiceOf(some))];
    return when(pairs.length, () => `<div class="overlaps"><h3 class="big">겹치는 날</h3>${Object.keys(RULES).filter((id) => byRule.has(id)).map((id) => ruled(RULES[id], byRule.get(id))).join("")}${choices.map(([choice, some], i) => ruled(`${when(!i, () => `${TOGETHER_TOO} `)}${choice}`, some)).join("")}</div>`);
  }
  const notes = () => when(spells.length || pairs.length, () => `<div class="day-notes">${care()}${overlaps()}</div>`);

  const ways = () => `<nav class="jumps"><p><a href="#by-name">할 일로 찾기</a><a href="#by-month">달로 찾기</a></p>${when(spells.length, () => `<p class="of-month care"><a href="#care">조심할 때 ${spells.map(spellText).join(", ")}</a></p>`)}</nav>`;
  const together = () => `<section id="all">${top}<div class="text">${ways()}${byNameHead}<ul class="blocks">${ordered.map(entry).join("")}</ul>${notes()}<h3 class="big" id="by-month">달로 찾기</h3>${yearTable(keys)}</div></section>`;
  /** 파일의 덩이. 표는 달마다 한 덩이이고, 머리 줄은 쪽의 첫 덩이에만 보인다(board.css의 :has) */
  const sheets = () => {
    const entries = ordered.map((kind, i) => `${when(!i, () => byNameHead)}<ul class="blocks">${entry(kind)}</ul>`);
    const months = keys.map((key, i) => when(!i, () => '<h3 class="big">달로 찾기</h3>') + yearTable([key]));
    return [top + entries[0], ...entries.slice(1), ...[care(), overlaps()].filter(Boolean).map((one) => `<div class="day-notes">${one}</div>`), ...months].filter(Boolean);
  };
  return { ordered, together, sheets };
}
