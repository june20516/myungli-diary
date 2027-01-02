// 특별한 날의 그림(하나, 모아 보는 판)과 달 칸. 시안의 모든 화면과 파일이 함께 쓴다. 문구는 writing의 안(#2118)과 가안이다
import { boardOf, rowsBetween, monthsFrom, runsOf, touches } from "../../web/toss/board/board.js";
import { PROPS, propOf } from "../2026-12-30-toss-story/draw.js";
import { at, day, head, monthOf, picture, query, range, tagPoses, text, weekday, when } from "../2026-12-30-toss-body/parts.js";

const WRITTEN = 6, NEAREST = 3;
const IMG = "/docs/identity/design/web/toss/story/img/";
const onOf = (ground) => (["--sun", "--mint"].includes(ground) ? "var(--ink)" : "#fff");

const timesOf = ({ period, allPeriods, allDates }) => allPeriods ?? (period ? [period] : runsOf(allDates ?? []));
/** 앞서 만든 리포트의 한마디가 조심할 달을 말하는가(AQ12-R4). 새 리포트에는 없어 시안은 ?oldnote일 때만 둔다 */
const saysCare = ({ note }) => Boolean(note) && text(note).includes("조심할 달");
/** 이어진 날을 하루씩 */
const eachDay = ({ start, end }) => Array.from({ length: daysIn({ start, end }) }, (_, i) => new Date(at(start).getTime() + i * 86400000).toISOString().slice(0, 10)).map((date) => ({ start: date, end: date }));
const daysIn = ({ start, end }) => (at(end) - at(start)) / 86400000 + 1;
/** 긴 기간이 하루씩만, 모두 세 번까지 끊겼으면 한 기간과 빠진 날로 적는다. 아니면 undefined */
const GAPS = 3;
function joinedOf(runs) {
  const gaps = runs.slice(1).map(({ start }, i) => ({ start: new Date(at(runs[i].end).getTime() + 86400000).toISOString().slice(0, 10), until: start }));
  const isJoined = gaps.length > 0 && gaps.length <= GAPS && gaps.every(({ start, until }) => daysIn({ start, end: until }) === 2) && runs.some((run) => daysIn(run) > 7);
  return isJoined ? { start: runs[0].start, end: runs.at(-1).end, except: gaps.map(({ start }) => start) } : undefined;
}
/** 날이 많을 때의 묶음말: 모두 22번, 2일씩 6번. "22일"은 날짜로도 읽혀 번으로 센다 */
function countOf(runs) {
  const lengths = new Set(runs.map(daysIn));
  const [length] = lengths;
  if (lengths.size === 1 && length > 1) return `${length}일씩 ${runs.length}번`;
  return `모두 ${runs.length}번`;
}
export const color = ({ ground, line }) => (ground ? `style="--ground:var(${ground});--on:${onOf(ground)}"` : line ? `style="--ground:var(--ink)"` : "");
export const look = ({ ground, line }) => (ground || line ? "" : "film");
export const monthName = ({ month, year }) => `<p class="month">${when(year, () => `<small>${year}년</small>`)}${month}월</p>`;
export const TAIL = { from: "부터", to: "까지", through: "내내" };
/** 하루 (금), 이틀 (수, 목), 사흘부터 (금~월) */
const weekNames = (names, length) => `<small>(${names.join(length === 2 ? ", " : "~")})</small>`;
export const week = ({ weekdays, start, end }) => weekNames(weekdays.map(({ name }) => name), daysIn({ start, end }));
const shortName = (title) => title.replace(/(기) 좋은 \S+$/, "$1");
/** 첫 날짜 칸부터 마지막 칸까지. inside(month)가 칸의 속을 그린다 */
export const cells = (months, inside, extra = () => "") => months.map((month) => `<div class="${month.pieces?.length === 0 ? "empty" : ""}${month.gone ? " gone" : ""}" ${extra(month)}>${monthName(month)}${inside(month)}</div>`).join("");

/** 2027년이 아닌 날짜에는 해를 붙인다 */
const dayWithYear = (iso) => `${iso.startsWith("2027") ? "" : `${iso.slice(0, 4)}년 `}${day(iso)}`;
/** 조심할 때. 이어진 달은 한 기간으로 적어 한눈에와 같은 말이 되게 한다 */
const spells = (months) => months.reduce((all, { flow, start, end }, i) => {
  if (flow !== "caution") return all;
  return months[i - 1]?.flow === "caution" ? [...all.slice(0, -1), { start: all.at(-1).start, end }] : [...all, { start, end }];
}, []);
/** 리포트 하나의 특별한 날. today보다 앞은 옅게 둔다. still이면 남은 날을 세지 않는다(파일) */
export function specialOf(report, { today, still = false }) {
  const from = report.calendar.countsFrom ?? report.start, { best, trip, promise } = report.specialDays, tags = report.tags ?? [];
  const cautions = spells(report.months), poses = tagPoses(tags);
  const kinds = [
    best && { id: "best", title: "2027년에 가장 좋은 날", prop: PROPS.best, sheep: "star", runs: [{ start: best.date, end: best.date }], text: best.text, note: best.note },
    trip && { id: "trip", title: "여행 가기 좋은 날", prop: PROPS.trip, sheep: "trip", runs: [trip], text: trip.text, note: trip.note },
    ...tags.map((tag, i) => ({ id: `tag-${i}`, title: text(tag.title), months: tag.count?.unit === "month" ? tag.count.value : 0, prop: propOf(tag), sheep: poses[i], runs: timesOf(tag), whole: !tag.count, text: tag.text, note: tag.note })),
    promise && { id: "promise", title: "중요한 이야기 나누기 좋은 날", prop: PROPS.promise, sheep: "note", runs: runsOf(promise.dates), text: promise.text, note: promise.note },
  ].filter(Boolean);
  const state = (run) => `${run.end < today ? " past" : ""}${touches(run, cautions) ? " care" : ""}`;
  const date = (kind) => (piece) => `<span class="date ${piece.shape} ${look(kind)}${state(piece)}">${piece.shape === "whole" ? `${piece.days}${week(piece)}` : `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}`}</span>`;
  /** 하루나 며칠 하나뿐이면 판을 그리지 않는다. 날짜가 이름 바로 아래에 있다(AQ13) */
  const hasBoard = ({ runs, whole }) => !whole && (runs.length > 1 || daysIn(runs[0]) > 7);
  const boardMonths = (kind) => rowsBetween(boardOf(from, [kind]));
  const board = (kind, months = boardMonths(kind)) => `<div class="board" ${color(kind)}>${cells(months, ({ pieces }) => `<div class="dates">${pieces.map(date(kind)).join("") || '<span class="none">없음</span>'}</div>`)}</div>`;
  const coming = ({ runs, whole }) => (whole ? undefined : runs.find(({ end }) => end >= today));
  function nextDay(kind) {
    const run = coming(kind);
    if (!run || run.start < today) return "";
    const left = (at(run.start) - at(today)) / 86400000, rest = left > 0 ? `${kind.runs.length === 1 && run.start !== run.end ? "시작까지 " : ""}${left}일 남았어요` : "오늘이에요";
    return `<p class="next-day">${kind.runs.length === 1 ? rest : `<span>가장 가까운 날은 ${day(run.start)} ${weekday(run.start)}이에요.</span> <span>${rest}</span>`}</p>`;
  }
  /** 때가 하나면 수 대신 그 날짜를 적는다. 이레까지는 요일을 붙이고, 더 길면 길이를 적는다 */
  const exceptText = ({ except }) => `${except.map(dayWithYear).join(", ")}은 빼고`;
  function whenOf({ runs, whole, months }, brief = false) {
    if (whole) return "한 해 내내";
    const joined = joinedOf(runs);
    if (joined) return dateText(joined);
    if (runs.length > 1) return countOf(runs);
    const length = daysIn(runs[0]);
    return `${dateText(runs[0])}${when(!brief && length > 7, () => `, ${months ? `${months}개월` : `${length}일 동안`}`)}`;
  }
  /** 조심할 때는 기간으로 한 번만 말한다(AQ12-R5). 그 안에 드는 날이 있을 때, 날짜보다 먼저 */
  const CARE_TIP = "평소보다 일을 줄이는 때예요. 특별한 날에는 그날의 일 하나만 하고, 다른 날에는 쉬엄쉬엄 지내세요.";
  const careIn = (runs) => cautions.filter((month) => runs.some((run) => run.end >= today && touches(run, [month])));
  /** tip은 모아 보는 화면에서 한 번만(AQ13-R4) */
  const careHead = (months, tip = false) => `<div class="care-note"><p class="name"><i class="month-sign caution"></i>조심할 때 <span>${months.map(({ start, end }) => `${day(start)}~${dayWithYear(end)}`).join(", ")}</span></p>${when(tip, () => `<p class="todo">${CARE_TIP}${when(report.glance?.caution && !query.has("old"), () => " 무엇을 조심할지는 리포트 맨 앞에 적혀 있어요.")}</p>`)}</div>`;
  const careNote = (runs, tip) => when(careIn(runs).length, () => careHead(careIn(runs), tip));
  const itemCare = (kind) => when(!query.has("oldnote") || !saysCare(kind), () => careNote(kind.runs));
  const textOf = ({ text: { segments, leadCount } }) => [segments.slice(0, leadCount), segments.slice(leadCount)].map((some) => some.map((one) => one.text).join("").trim());
  const itemHead = (kind) => head(`<h3 class="big">${kind.title}</h3><p class="name">${whenOf(kind)}</p>${when(joinedOf(kind.runs), () => `<p class="small">${exceptText(joinedOf(kind.runs))}</p>`)}`, picture({ kind: "chapter", sheep: kind.sheep, prop: kind.prop }), kind.ground);
  const itemRest = (kind) => `<p class="rest">${textOf(kind)[1]}</p>${when(kind.note && (query.has("oldnote") || !saysCare(kind)), () => `<p class="small quiet">${text(kind.note)}</p>`)}`;
  const itemFirst = (kind) => `<p class="first">${textOf(kind)[0]}</p>`;
  const item = (kind, drawing = board) => `<section id="${kind.id}">${itemHead(kind)}
      <div class="text">${itemFirst(kind)}${when(!kind.whole, () => `<div class="when">${when(!still, () => nextDay(kind))}${itemCare(kind)}${when(hasBoard(kind), () => drawing(kind))}</div>`)}${itemRest(kind)}</div></section>`;
  /** 파일의 덩이. 판은 한 줄(석 달)씩 나눠 쪽을 넘긴다. 남은 날은 세지 않는다 */
  function fileItem(kind) {
    const months = hasBoard(kind) ? boardMonths(kind) : [];
    const rows = months.flatMap((_, i) => (i % 3 ? [] : [`<div class="when">${board(kind, months.slice(i, i + 3))}</div>`]));
    return [itemHead(kind) + itemFirst(kind) + when(!kind.whole, () => itemCare(kind)) + (rows[0] ?? ""), ...rows.slice(1), itemRest(kind)];
  }
  /** 2월 19일(금), 5월 21~24일(금~월). 이레보다 길면 요일을 뺀다 */
  function dateText({ start, end }) {
    const until = monthOf(start) === monthOf(end) ? `${at(end).getUTCDate()}일` : start.slice(0, 4) === end.slice(0, 4) ? day(end) : dayWithYear(end);
    const names = [...new Set([start, end])].map((iso) => weekday(iso)[0]);
    return `${start === end ? dayWithYear(start) : `${dayWithYear(start).slice(0, until.includes("월") ? undefined : -1)}~${until}`}${when(daysIn({ start, end }) <= 7, () => weekNames(names, daysIn({ start, end })))}`;
  }
  const many = (kind) => kind.runs.length > WRITTEN;
  /** 적을 날과 그 뒤의 수. limit을 넘으면 가까운 셋만 */
  function nearest({ runs }, limit = WRITTEN) {
    const left = runs.filter(({ end }) => end >= today), all = left.length ? left : runs;
    const shown = runs.length > limit ? all.slice(0, NEAREST) : all;
    return { shown, rest: all.length - shown.length };
  }
  /** 첫머리의 한 줄: 셋까지, 나머지는 수로 */
  const shortDates = (kind) => { const { shown, rest } = nearest(kind, NEAREST); const joined = joinedOf(kind.runs); if (joined) return [dateText(joined), `<small>${exceptText(joined)}</small>`]; return [...shown.map(dateText), ...(rest ? [`<small>그 뒤로 ${rest}번 더 있어요</small>`] : [])]; };
  /** 달로 묶은 날짜: 2월 14, 26일. 이틀 넘게 이어지면 10~11, 달을 넘으면 30~5월 1 */
  const inMonth = ({ start, end }) => `${at(start).getUTCDate()}${when(start !== end, () => `~${monthOf(start) === monthOf(end) ? at(end).getUTCDate() : day(end).slice(0, -1)}`)}`;
  /** 드문 것부터. 많은 것이 드문 것을 묻지 않게 한다 */
  const rareFirst = [...kinds].sort((a, b) => (a.whole ?? false) - (b.whole ?? false) || (a.runs.length > WRITTEN) - (b.runs.length > WRITTEN));
  const sticker = (kind) => `<img class="prop" src="${IMG}${kind.prop}.webp" alt="">`;
  const timedMonths = boardOf(from, kinds.filter(({ whole }) => !whole)).filter(({ gone }) => !gone);
  const name = (id) => { const kind = kinds.find((one) => one.id === id); return `<span>${sticker(kind)}${kind.title}</span>`; };
  const list = (some) => `<dl>${some.map((piece) => `<div><dt>${piece.shape === "whole" ? `${piece.days}일 ${week(piece)}` : `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}`}</dt><dd>${piece.ids.map(name).join("")}</dd></div>`).join("")}</dl>`;
  // 조심할 때에 드는 날은 이어져 있으므로 한 묶음으로 감싸고 머리에 기간을 적는다
  const monthGroups = (pieces) => pieces.reduce((all, piece) => {
    const care = cautions.find((one) => touches(piece, [one]));
    return all.at(-1)?.care === care && all.length ? [...all.slice(0, -1), { care, some: [...all.at(-1).some, piece] }] : [...all, { care, some: [piece] }];
  }, []).map(({ care, some }) => (care ? `<div class="care-group">${careHead([care])}${list(some)}${when(care.end.slice(0, 7) > some.at(-1).start.slice(0, 7), () => `<p class="small">${dayWithYear(care.end)}까지 이어져요.</p>`)}</div>` : list(some))).join("");
  const allCare = () => careNote(kinds.filter(({ whole }) => !whole).flatMap(({ runs }) => runs), true);
  const top = `<div class="head film" style="--at:0% 0%"><div class="words"><h2 class="big">2027년의 특별한 날</h2><p class="small">${from === report.start ? "사주에서는 새해가 2월 4일에 시작해요. 그날부터 1년 치를 담았어요." : `${day(from)}부터 2028년 2월 4일까지 남은 날을 담았어요.`}</p></div>${picture({ kind: "chapter", sheep: "star" })}</div>`;
  const isLong = ({ runs, whole }) => whole || runs.some((run) => daysIn(run) > 7);
  const rare = rareFirst.filter((kind) => !many(kind) && !isLong(kind)), long = rareFirst.filter(isLong), often = rareFirst.filter((kind) => many(kind) && !isLong(kind));
  const entry = (kind, dates = "") => `<li>${sticker(kind)}<div><div class="name-row"><h4 class="name">${kind.title}</h4>${goReading(kind)}</div><p class="todo">${textOf(kind)[0]}</p>${dates}</div></li>`;
  const goReading = (kind) => when(!still, () => `<a class="go" href="#${kind.id}" aria-label="${kind.title} 풀이 보기">풀이 보기</a>`);
  const stickers = (kind) => `<p class="stuck">${nearest(kind, Infinity).shown.map((run) => `<span class="date film">${dateText(run)}</span>`).join("")}</p>`;
  function joinedDates(kind) {
    const joined = joinedOf(nearest(kind, Infinity).shown);
    return joined && `<p class="stuck"><span class="date film">${dateText(joined)}</span></p><p class="todo">${exceptText(joined)}</p>`;
  }
  const longDates = (kind) => (kind.whole ? `<p class="stuck"><span class="date film">한 해 내내</span></p>` : joinedDates(kind) ?? stickers(kind));
  const group = (title, some) => when(some.length, () => `<h3 class="big">${title}</h3><ul class="blocks">${some.map((kind) => entry(kind, longDates(kind))).join("")}</ul>`);
  const oftenHead = () => when(often.length, () => `<div class="often-head"><h3 class="big">자주 오는 날</h3><p class="todo">모두 챙기지 않아도 돼요. 편한 날을 골라 쓰세요. 요일은 토요일과 일요일에만 적었어요.</p></div>`);
  /** 표에서는 주말이 하루라도 든 때에만 요일을 붙인다. 이틀이면 둘 다 적는다 */
  function weekend(run) {
    const names = eachDay(run).map(({ start }) => weekday(start)[0]);
    const label = names.length > 2 ? `${names[0]}~${names.at(-1)}` : names.join(", ");
    return when(names.some((name) => "토일".includes(name)), () => `<small>(${label})</small>`);
  }
  const datesKey = ({ runs }) => JSON.stringify(runs);
  /** 자주 오는 날들의 표. 줄은 달, 칸은 이름이라 같은 달의 날짜가 나란히 놓인다 */
  /** 화면에서는 한 표(가장 길어야 열세 달). 파일에서는 한 쪽에 드는 줄 수로 나누고 쪽마다 머리 줄을 다시 적는다 */
  function ledgers(rows = 13) {
    const left = often.map((kind) => ({ ...kind, months: Map.groupBy(nearest(kind, Infinity).shown, ({ start }) => start.slice(0, 7)) }));
    // 날이 모두 같은 이름은 한 칸에 모은다. 같은 숫자 줄이 나란히 되풀이되지 않는다
    const columns = [...Map.groupBy(left, datesKey).values()];
    const keys = [...new Set(left.flatMap(({ months }) => [...months.keys()]))].sort();
    const cell = (column, key) => `<td data-name="${column.map(({ title }) => shortName(title)).join(", ")}">${(column[0].months.get(key) ?? []).map((run, i, all) => `<span>${inMonth(run)}${weekend(run)}${i < all.length - 1 ? "," : ""}</span>`).join(" ") || '<span class="none">없음</span>'}</td>`;
    const table = (some) => `<div class="ledger"><table class="wide"><thead class="film"><tr><th>달</th>${columns.map((column) => `<th><p class="heads">${column.map(sticker).join("")}</p><span>${column.map(({ title }) => shortName(title)).join(",<br>")}</span></th>`).join("")}</tr></thead><tbody>${some.map((key) => `<tr><th>${when(key > "2028", () => "<small>2028년</small>")}${Number(key.slice(5))}월</th>${columns.map((column) => cell(column, key)).join("")}</tr>`).join("")}</tbody></table></div>`;
    return Array.from({ length: Math.ceil(keys.length / rows) }, (_, i) => table(keys.slice(i * rows, (i + 1) * rows)));
  }
  /** 하루에 이름이 둘 넘게 드는 날. 길게 이어지는 때는 세지 않는다 */
  const shared = boardOf(from, kinds.filter((kind) => !isLong(kind)).map((kind) => ({ id: kind.id, runs: kind.runs.flatMap(eachDay) }))).flatMap(({ pieces }) => pieces).filter(({ ids, end }) => ids.length > 1 && end >= today);
  /** 겹치는 짝마다 소품, 이름, 날짜. 날짜만 적으면 무엇이 겹치는지 다시 찾게 된다 */
  const pairs = [...Map.groupBy(shared, ({ ids }) => ids.join())].map(([, pieces]) => ({ some: pieces[0].ids.map((id) => kinds.find((kind) => kind.id === id)), pieces }));
  const pair = ({ some, pieces }) => `<li><p class="props">${some.map(sticker).join("")}</p><div><p class="name">${some.map(({ title }) => `<span>${shortName(title)}</span>`).join(", ")}</p><p class="todo">${new Set(some.map(datesKey)).size === 1 ? "날짜가 모두 같아요." : pieces.map(({ start }) => `<span>${dayWithYear(start)}</span>`).join(", ")}</p></div></li>`;
  const notes = () => when(pairs.length || allCare(), () => `<div class="day-notes">${when(pairs.length, () => `<div><h3 class="name">겹치는 날</h3><p class="todo">하루에 하나만 고르세요.${when(long.length, () => " 길게 이어지는 때의 일은 다른 날 해도 돼요.")}</p><ul class="pairs">${pairs.map(pair).join("")}</ul></div>`)}${allCare()}</div>`);
  const together = () => `<section id="all">${top}<div class="text">${group("드물게 오는 날", rare)}${group("길게 이어지는 때", long)}${when(often.length, () => `${oftenHead()}<ul class="blocks often">${often.map((kind) => entry(kind)).join("")}</ul>${ledgers().join("")}<a class="btn line to-months" href="#months">한 달씩 모아 보기</a>`)}${notes()}</div></section>`;
  /** 열두 달의 달력에 놓을 소품과 그 아래의 목록. 길게 이어지는 때는 넣지 않는다 */
  const shortKinds = kinds.filter((kind) => !isLong(kind));
  const propsOn = (date) => shortKinds.filter(({ runs }) => runs.some(({ start, end }) => start <= date && date <= end)).map(({ prop }) => `<img src="${IMG}${prop}.webp" alt="">`).join("");
  function daysList({ start, end }) {
    const inside = shortKinds.map((kind) => ({ id: kind.id, runs: kind.runs.filter((run) => run.start <= end && start <= run.end && run.end >= today) }));
    const pieces = boardOf(from, inside).flatMap(({ month, pieces }) => pieces.filter(({ shape }) => ["whole", "from"].includes(shape)).map((piece) => ({ ...piece, month })));
    return when(pieces.length, () => `<div class="month-list"><h4 class="name">이달의 특별한 날</h4><dl>${pieces.map((piece) => `<div><dt>${dateText(piece)}</dt><dd>${piece.ids.map(name).join("")}</dd></div>`).join("")}</dl></div>`);
  }
  /** 파일: 종류별로 본 것, 이어서 월별로 본 열두 달 */
  const monthsText = () => timedMonths.filter(({ pieces }) => pieces.length).map(({ key, pieces, month }) => `<div class="month-list"><p class="name">${when(key > "2028", () => "2028년 ")}${month}월</p>${monthGroups(pieces)}</div>`);
  const sheets = () => {
    const titled = (title, some, dates) => some.map((kind, i) => `${when(!i, () => title)}<ul class="blocks">${entry(kind, dates(kind))}</ul>`);
    const all = [...titled(`<h3 class="big">드물게 오는 날</h3>`, rare, stickers), ...titled(`<h3 class="big">길게 이어지는 때</h3>`, long, longDates), ...titled(oftenHead(), often, () => ""), ...ledgers(7), notes()].filter(Boolean);
    const months = monthsText();
    return [top + all[0], ...all.slice(1), ...months.map((one, i) => (i ? one : `<h3 class="big">달마다 보기</h3>${one}`))];
  };
  /** 때가 하나이거나 하나로 적는가. 첫머리에서는 날짜 위의 묶음말과 소품 세기를 뺀다 */
  const isOne = ({ runs, whole }) => !whole && (runs.length === 1 || Boolean(joinedOf(runs)));
  return { kinds, isOne, item, shortDates, dateText, fileItem, together, propsOn, daysList, sheets, board, whenOf, state };
}
