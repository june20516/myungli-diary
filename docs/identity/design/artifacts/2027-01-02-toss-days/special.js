// 특별한 날의 그림(하나, 모아 보는 판)과 달 칸. 시안의 모든 화면과 파일이 함께 쓴다. 문구는 writing의 안(#2118)과 가안이다
import { boardOf, rowsBetween, monthsFrom, runsOf, touches } from "../../web/toss/board/board.js";
import { PROPS, propOf } from "../2026-12-30-toss-story/draw.js";
import { at, day, head, monthOf, picture, query, range, tagPoses, text, weekday, when } from "../2026-12-30-toss-body/parts.js";

const WRITTEN = 6, NEAREST = 3;
/** 한 달에 이만큼 들면 달을 한 줄에 하나씩 놓는다. 두 달씩이면 줄이 꺾인다 */
const CROWDED = 5;
const IMG = "/docs/identity/design/web/toss/story/img/";
const GROUNDS = ["--violet", "--sun", "--mint", "--night"];
const onOf = (ground) => (["--sun", "--mint"].includes(ground) ? "var(--ink)" : "#fff");

// writing이 정한 새 이름과 할 일 한 문장(#2118). 견본 응답에는 아직 앞 이름이 들어 있다
/** 견본 응답의 여행 글은 옛글이라 할 일과 같은 말을 한다. writing의 새 글(new_year.day.trip.north, trip_length.long)에서 할 일 뒤의 문장 */
const TRIP_TEXT = { leadCount: 1, segments: [{ text: "이 사주에 필요한 기운을 북쪽에서 찾을 수 있다고 봐요." }, { text: "좋은 날에 주말이 들어 있으니, 이틀만 다녀와도 돼요." }] };
const COPY = {
  jaeseong_day: ["돈 이야기 꺼내기 좋은 날", "받을 돈이나 함께 낼 돈이 있다면 이날 말해 보세요."], gwanseong_day: ["맡은 일 마무리하기 좋은 날", "하기로 한 일을 이날 끝내고, 다 됐다고 알려 주세요."],
  inseong_day: ["고수에게 한 수 배우기 좋은 날", "요리든 기타든, 주변에서 잘하는 사람에게 비결을 물어보세요."], samhap: ["여럿이 모이기 좋은 날", "식사든 소풍이든, 여럿이 모이는 일을 이날로 잡아 보세요."],
  gwiin_year: ["귀인에게 부탁하기 좋은 해", "어려운 일이 생기면 믿을 만한 사람에게 먼저 말해 보세요."], dohwa: ["차려입고 나서기 좋은 날", "아끼느라 못 입던 옷을 꺼내 입고 사진도 한 장 남겨 보세요."],
  hwagae: ["조용히 몰두하기 좋은 날", "글, 그림, 공부 가운데 하나를 골라 조용한 자리에서 해 보세요."], good_days_run: ["미룬 일 몰아서 하기 좋은 며칠", "옷장 정리든 밀린 책이든, 하나를 골라 이 며칠에 끝내 보세요."],
  good_months_run: ["새로운 것 시작하기 좋은 때", "운동이든 악기든, 몇 달은 해야 느는 것을 시작해 보세요."], cheonsa: ["미안했던 일 풀기 좋은 날", "늦은 사과라도 이날 짧게 전해 보세요."],
};
const timesOf = ({ period, allPeriods, allDates }) => allPeriods ?? (period ? [period] : runsOf(allDates ?? []));
/** 앞서 만든 리포트의 한마디가 조심할 달을 말하는가(AQ12-R4). 새 리포트에는 없어 시안은 ?oldnote일 때만 둔다 */
const saysCare = ({ note }) => Boolean(note) && text(note).includes("조심할 달");
const daysIn = ({ start, end }) => (at(end) - at(start)) / 86400000 + 1;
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
export const pin = (kind) => `<i class="pin ${look(kind)} ${kind.line ? "line" : ""}" ${kind.line ? "" : color(kind)}><img src="${IMG}${kind.prop}.webp" alt=""></i>`;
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
    best && { id: "best", title: "2027년에 가장 좋은 날", todo: "꼭 잘됐으면 하는 일 하나를 이날로 잡아 보세요.", prop: PROPS.best, sheep: "star", runs: [{ start: best.date, end: best.date }], text: best.text, note: best.note },
    trip && { id: "trip", title: "여행 가기 좋은 날", todo: "사는 지역보다 북쪽에 있는, 강이나 바다가 보이는 숙소를 찾아보세요.", prop: PROPS.trip, sheep: "trip", runs: [trip], text: TRIP_TEXT, note: trip.note },
    ...tags.map((tag, i) => ({ id: `tag-${i}`, title: COPY[tag.kind]?.[0] ?? text(tag.title), todo: COPY[tag.kind]?.[1], months: tag.count?.unit === "month" ? tag.count.value : 0, prop: propOf(tag), sheep: poses[i], ground: GROUNDS[i], runs: timesOf(tag), whole: !tag.count, text: tag.text, note: tag.note })),
    promise && { id: "promise", title: "중요한 이야기 나누기 좋은 날", todo: "어려운 부탁이나 화해, 중요한 의논이 있다면 이날 만나서 이야기해 보세요.", prop: PROPS.promise, sheep: "note", line: true, runs: runsOf(promise.dates), text: promise.text, note: promise.note },
  ].filter(Boolean);
  const state = (run) => `${run.end < today ? " past" : ""}${touches(run, cautions) ? " care" : ""}`;
  const date = (kind) => (piece) => `<span class="date ${piece.shape} ${look(kind)}${state(piece)}">${piece.shape === "whole" ? `${piece.days}${week(piece)}` : `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}`}</span>`;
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
  function whenOf({ runs, whole, months }, brief = false) {
    if (whole) return "한 해 내내";
    if (runs.length > 1) return countOf(runs);
    const length = daysIn(runs[0]);
    return `${dateText(runs[0])}${when(!brief && length > 7, () => `, ${months ? `${months}개월` : `${length}일 동안`}`)}`;
  }
  /** 조심할 때는 기간으로 한 번만 말한다(AQ12-R5). 그 안에 드는 날이 있을 때, 날짜보다 먼저 */
  const CARE_TIP = "이때는 하루에 한 가지만 하세요.";
  const careIn = (runs) => cautions.filter((month) => runs.some((run) => run.end >= today && touches(run, [month])));
  const careHead = (months) => `<div class="care-note"><p class="name"><i class="month-sign caution"></i>조심할 때 <span>${months.map(({ start, end }) => `${day(start)}~${dayWithYear(end)}`).join(", ")}</span></p><p>${CARE_TIP}</p></div>`;
  const careNote = (runs) => when(careIn(runs).length, () => careHead(careIn(runs)));
  const itemCare = (kind) => when(!query.has("oldnote") || !saysCare(kind), () => careNote(kind.runs));
  const textOf = ({ text: { segments, leadCount } }) => [segments.slice(0, leadCount), segments.slice(leadCount)].map((some) => some.map((one) => one.text).join("").trim());
  const itemHead = (kind) => head(`<h3 class="big">${kind.title}</h3><p class="name">${whenOf(kind)}</p>`, picture({ kind: "chapter", sheep: kind.sheep, prop: kind.prop }), kind.ground);
  const itemRest = (kind) => `<p class="rest">${kind.todo ? textOf(kind)[0] : ""} ${textOf(kind)[1]}</p>${when(kind.note && (query.has("oldnote") || !saysCare(kind)), () => `<p class="small quiet">${text(kind.note)}</p>`)}`;
  const itemFirst = (kind) => `<p class="first">${kind.todo ?? textOf(kind)[0]}</p>`;
  const item = (kind, drawing = board) => `<section id="${kind.id}">${itemHead(kind)}
      <div class="text">${itemFirst(kind)}${when(!kind.whole, () => `<div class="when">${when(!still, () => nextDay(kind))}${itemCare(kind)}${drawing(kind)}</div>`)}${itemRest(kind)}</div></section>`;
  /** 파일의 덩이. 판은 한 줄(석 달)씩 나눠 쪽을 넘긴다. 남은 날은 세지 않는다 */
  function fileItem(kind) {
    const months = kind.whole ? [] : boardMonths(kind);
    const rows = months.flatMap((_, i) => (i % 3 ? [] : [`<div class="when">${board(kind, months.slice(i, i + 3))}</div>`]));
    return [itemHead(kind) + itemFirst(kind) + when(!kind.whole, () => itemCare(kind)) + (rows[0] ?? ""), ...rows.slice(1), itemRest(kind)];
  }
  const monthKeys = monthsFrom(from, []).filter(({ gone }) => !gone);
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
  const shortDates = (kind) => { const { shown, rest } = nearest(kind, NEAREST); return [...shown.map(dateText), ...(rest ? [`<small>그 뒤로 ${rest}번 더 있어요</small>`] : [])]; };
  /** 달로 묶은 날짜: 2월 14, 26일. 이틀 넘게 이어지면 10~11, 달을 넘으면 30~5월 1 */
  const inMonth = ({ start, end }) => `${at(start).getUTCDate()}${when(start !== end, () => `~${monthOf(start) === monthOf(end) ? at(end).getUTCDate() : day(end).slice(0, -1)}`)}`;
  const byMonths = (runs, months = [...Map.groupBy(runs, ({ start }) => start.slice(0, 7))]) => `<dl class="month-dates${when(months.some(([, list]) => list.length >= CROWDED), () => " one")}">${months.map(([key, list]) => `<div><dt>${when(key.startsWith("2028"), () => "<small>2028년</small>")}${Number(key.slice(5))}월</dt><dd>${list.map((run, i) => `<span>${inMonth(run)}${i < list.length - 1 ? "," : "일"}</span>`).join(" ")}</dd></div>`).join("")}</dl>`;
  /** 하나뿐인 날은 크게, 여섯 번까지는 요일과 함께, 일곱 번부터는 달로 묶어 적는다. 날짜를 접지 않는다(AQ12-R10) */
  function written(kind) {
    if (kind.whole) return `<p class="dates-line">한 해 내내</p>`;
    const { shown } = nearest(kind, Infinity);
    if (many(kind)) return byMonths(shown);
    if (kind.runs.length === 1) return `<p class="dates-line">${dateText(shown[0])}</p>`;
    // 이어진 날과 해가 붙는 날은 길어서 넓은 칸에 놓는다
    return `<p class="after${shown.some(({ start, end }) => start !== end || start.startsWith("2028")) ? " spans" : ""}">${shown.map((run) => `<span>${dateText(run)}</span>`).join("")}</p>`;
  }
  /** 드문 것부터. 많은 것이 드문 것을 묻지 않게 한다 */
  const rareFirst = [...kinds].sort((a, b) => (a.whole ?? false) - (b.whole ?? false) || (a.runs.length > WRITTEN) - (b.runs.length > WRITTEN));
  const sticker = (kind) => `<img class="prop" src="${IMG}${kind.prop}.webp" alt="">`;
  const timedMonths = boardOf(from, kinds.filter(({ whole }) => !whole)).filter(({ gone }) => !gone);
  const bestKey = best?.date.slice(0, 7), bestSign = `<img src="${IMG}${PROPS.best}.webp" alt="">`;
  const name = (id) => { const kind = kinds.find((one) => one.id === id); return `<span>${sticker(kind)}${kind.title}</span>`; };
  const list = (some) => `<dl>${some.map((piece) => `<div><dt>${piece.shape === "whole" ? `${piece.days}일 ${week(piece)}` : `${piece.days}${piece.days && "일"}${TAIL[piece.shape]}`}</dt><dd>${piece.ids.map(name).join("")}</dd></div>`).join("")}</dl>`;
  // 조심할 때에 드는 날은 이어져 있으므로 한 묶음으로 감싸고 머리에 기간을 적는다
  const monthGroups = (pieces) => pieces.reduce((all, piece) => {
    const care = cautions.find((one) => touches(piece, [one]));
    return all.at(-1)?.care === care && all.length ? [...all.slice(0, -1), { care, some: [...all.at(-1).some, piece] }] : [...all, { care, some: [piece] }];
  }, []).map(({ care, some }) => (care ? `<div class="care-group">${careHead([care])}${list(some)}${when(care.end.slice(0, 7) > some.at(-1).start.slice(0, 7), () => `<p class="small">${dayWithYear(care.end)}까지 이어져요.</p>`)}</div>` : list(some))).join("");
  const monthPanel = (key) => {
    const { pieces, month } = timedMonths.find((one) => one.key === key);
    const button = (one) => `<button aria-pressed="${one.key === key}">${when(one.key === "2028-01", () => "<small>2028년</small>")}${one.month}월${when(!one.pieces.length, () => "<small>없음</small>")}${when(one.key === bestKey, () => bestSign)}</button>`;
    return `<div class="month-panel"><div class="month-row">${timedMonths.map(button).join("")}</div>
      ${when(bestKey, () => `<p class="small best-key">${bestSign}<span>가장 좋은 날은 ${dateText({ start: best.date, end: best.date })}이에요.</span></p>`)}
      <div class="month-title"><h3 class="big">${month}월</h3>${picture({ kind: "alone", prop: `month-${key.slice(5)}` })}</div>${monthGroups(pieces) || "<p class=\"name\">이달에는 특별한 날이 없어요.</p>"}</div>`;
  };
  const allCare = () => careNote(kinds.filter(({ whole }) => !whole).flatMap(({ runs }) => runs));
  const top = `<div class="head film" style="--at:0% 0%"><div class="words"><h2 class="big">2027년의 특별한 날</h2><p class="small">${from === report.start ? "사주에서는 새해가 2월 4일에 시작해요. 그날부터 1년 치를 담았어요." : `${day(from)}부터 2028년 2월 4일까지 남은 날을 담았어요.`}</p></div>${picture({ kind: "chapter", sheep: "star" })}</div>`;
  const shown = query.get("open") ?? monthKeys[0].key;
  const byMonth = query.has("open");
  const daysOf = (key, runs) => runs.filter(({ start, end }) => start.slice(0, 7) <= key && key <= end.slice(0, 7));
  /** 겹칠 때 무엇을 따르는지. 리포트에서 한 번만 말한다(AQ12-R8) */
  const RULE = "<p class=\"rule\">특별한 날에는 이름에 적힌 일을 하면 돼요. 한 날에 이름이 둘이면 하나만 고르세요. 조심할 때와 겹쳐도 괜찮아요. 다른 일은 그날과 그달이 어떤지 보고 정하세요.</p>";
  const OVERVIEW = {
    // 안 1: 이름마다 한 덩이. 달로도 본다
    block: () => `${top}<div class="text">${RULE}${when(!still, () => `<div class="views">${["종류별로 보기", "월별로 보기"].map((name, i) => `<button aria-pressed="${byMonth === !!i}">${name}</button>`).join("")}</div>`)}${byMonth ? monthPanel(shown) : `<ul class="blocks">${rareFirst.map((kind) => `<li><a href="#${kind.id}">${sticker(kind)}<div><div class="name-row"><h3 class="name">${kind.title}</h3>${when(!still, () => `<span class="go">풀이 보기</span>`)}</div>${written(kind)}</div></a></li>`).join("")}</ul>${allCare()}`}</div>`,
    // 안 2: 왼쪽에 이름, 오른쪽에 열두 칸. 칸에 날짜
    table: () => `${top}<div class="text"><div class="grid12"><p><b></b>${monthKeys.map(({ month }) => `<i>${month}</i>`).join("")}</p>${rareFirst.map((kind) => `<p ${color(kind)}><b>${shortName(kind.title)}</b>${kind.whole ? "<em>한 해 내내</em>" : monthKeys.map(({ key }) => `<i class="${daysOf(key, kind.runs).length ? "on" : ""}">${daysOf(key, kind.runs).map(({ start }) => (start.slice(0, 7) === key ? Number(start.slice(8)) : "")).join("<br>")}</i>`).join("")}</p>`).join("")}</div></div>`,
    // 안 3: 이름을 고르면 그 일의 판만
    pick: () => { const on = kinds.find(({ id }) => id === (query.get("on") ?? "promise")) ?? kinds[0]; return `${top}<div class="text"><div class="marks">${rareFirst.map((kind) => `<button aria-pressed="${kind === on}">${sticker(kind)}${shortName(kind.title)}</button>`).join("")}</div><div><h3 class="big">${on.title}</h3><p class="name">${whenOf(on)}</p></div>${when(!on.whole, () => board(on))}</div>`; },
    // 안 4: 다가오는 차례
    next: () => { const list = boardOf(from, kinds.filter(({ whole }) => !whole)).flatMap(({ pieces, month }) => pieces.filter(({ shape, end }) => end >= today && shape !== "through" && shape !== "to").map((piece) => ({ ...piece, month }))).slice(0, 10); return `${top}<div class="text"><dl class="coming">${list.map((piece) => `<dt>${piece.month}월 ${piece.days}일 ${week(piece)}</dt><dd>${piece.ids.map((id) => kinds.find((kind) => kind.id === id)).map((kind) => `<span>${sticker(kind)}${kind.title}</span>`).join("")}</dd>`).join("")}</dl><button class="btn line">나머지 날도 보기</button></div>`; },
  };
  const together = (kind = "block") => `<section id="all">${OVERVIEW[kind]()}</section>`;
  /** 파일: 종류별로 본 것, 이어서 월별로 본 열두 달 */
  const monthsText = () => timedMonths.filter(({ pieces }) => pieces.length).map(({ key, pieces, month }) => `<div class="month-list"><p class="name">${when(key > "2028", () => "2028년 ")}${month}월</p>${monthGroups(pieces)}</div>`);
  const row = (kind) => `<div class="blocks"><div>${sticker(kind)}<div><h3 class="name">${kind.title}</h3>${written(kind)}</div></div></div>`;
  const sheets = () => {
    const rows = rareFirst.map(row), months = monthsText();
    return [top + RULE + rows[0], ...rows.slice(1), ...[allCare()].filter(Boolean), ...months.map((one, i) => (i ? one : `<h3 class="big">월별로 보기</h3>${one}`))];
  };
  return { kinds, item, row, shortDates, dateText, fileItem, together, sheets, board, whenOf, state };
}
