// 한 해의 판: 기간을 그리는 모든 그림이 함께 쓰는 달 축과, 그 위에 놓일 날짜. 틀(React 등)에 기대지 않고 값만 낸다.
// 날짜는 모두 "2027-02-14" 모양이고, 기간의 end는 마지막 날을 포함한다.
const DAY = 86_400_000;
const time = (date) => Date.parse(`${date}T00:00:00Z`);
const next = (date) => new Date(time(date) + DAY).toISOString().slice(0, 10);
const keyOf = (date) => date.slice(0, 7);
const numberOf = (date) => Number(date.slice(8));
const weekdayOf = (date) => "일월화수목금토"[new Date(time(date)).getUTCDay()];

/** 첫 칸은 2027년 2월이고 한 줄이 세 달(한 철)이다: 2~4, 5~7, 8~10, 11~1월 */
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2027, 1 + i)).toISOString().slice(0, 7));
/** 풀이 기간의 끝 나흘(2028년 2월 1~4일)은 놓일 날짜가 있을 때만 칸이 생긴다 */
const LAST = "2028-02";
const ROW = 3;

/** 이어진 날을 한 덩이로 묶는다 */
export function runsOf(dates) {
  const runs = [];
  for (const date of dates.toSorted()) {
    const last = runs.at(-1);
    if (last && next(last.end) === date) last.end = date;
    else runs.push({ start: date, end: date });
  }
  return runs;
}

/** 판에 놓일 달. from(리포트를 만든 날)이 든 줄부터이고, 그 줄에서 이미 끝난 달은 gone이다 */
export function monthsFrom(from, runs) {
  const first = Math.max(0, MONTHS.indexOf(keyOf(from)));
  const months = from >= `${LAST}-01` ? [] : MONTHS.slice(first - (first % ROW));
  const keys = months.length === 0 || runs.some(({ end }) => keyOf(end) === LAST) ? [...months, LAST] : months;
  return keys.map((key) => ({ key, month: Number(key.slice(5)), year: key === MONTHS[0] || key > "2027-12" ? key.slice(0, 4) : null, gone: key < keyOf(from) }));
}

const isWeekend = (day) => day === "토" || day === "일";
/** 하루면 [수], 이틀이면 [수, 목], 더 길면 첫날과 끝날 */
const weekdaysOf = (...dates) => [...new Set(dates)].map(weekdayOf).map((name) => ({ name, weekend: isWeekend(name) }));

/** 한 덩이가 그 달의 칸에서 보일 모습. 달을 넘으면 칸마다 나누고 from, through, to로 이어진 것을 알린다 */
function pieceIn(key, { start, end }) {
  const starts = keyOf(start) === key, ends = keyOf(end) === key;
  const length = (time(end) - time(start)) / DAY + 1;
  if (starts && ends) return { shape: "whole", start, end, length, days: start === end ? `${numberOf(start)}` : `${numberOf(start)}~${numberOf(end)}`, weekdays: weekdaysOf(start, end) };
  if (starts) return { shape: "from", start, end, length, days: `${numberOf(start)}`, weekdays: weekdaysOf(start) };
  if (ends) return { shape: "to", start, end, length, days: `${numberOf(end)}`, weekdays: weekdaysOf(end) };
  return start < key && key < end ? { shape: "through", start, end, length, days: "", weekdays: [] } : null;
}

/** 달마다 놓일 것. 달을 넘는 기간이 맨 위이고 나머지는 날짜 순서이다. 같은 날짜에 드는 것은 kinds로 모인다 */
export function boardOf(from, kinds) {
  const all = kinds.flatMap(({ id, runs }) => runs.map((run) => ({ id, ...run })));
  return monthsFrom(from, all).map((month) => {
    const pieces = new Map();
    for (const { id, ...run } of all) {
      const piece = pieceIn(month.key, run);
      if (piece === null) continue;
      const place = `${piece.start} ${piece.end}`;
      pieces.set(place, { ...piece, ids: [...(pieces.get(place)?.ids ?? []), id] });
    }
    return { ...month, pieces: [...pieces.values()].toSorted((a, b) => (a.shape === "whole") - (b.shape === "whole") || a.start.localeCompare(b.start) || a.end.localeCompare(b.end)) };
  });
}

/** 조심할 달(절기로 나눈 달)에 드는지. 기간은 하루라도 걸치면 든다 */
export const touches = ({ start, end }, periods) => periods.some((period) => start <= period.end && period.start <= end);

/** 날이 든 첫 줄(철)부터 마지막 줄까지. 가운데 줄은 비어도 그려야 달이 빠진 것으로 읽히지 않는다(AQ12-R13) */
export function rowsBetween(months) {
  const rowOf = (index) => Math.floor(index / ROW);
  const isFilled = ({ pieces }) => pieces.length > 0;
  const first = months.findIndex(isFilled);
  if (first === -1) return [];
  return months.slice(rowOf(first) * ROW, (rowOf(months.findLastIndex(isFilled)) + 1) * ROW);
}

/* 옛 규칙. web이 rowsBetween으로 바꾸면 지운다 */
/** 표시가 하나도 없는 줄(철)을 뺀다. 칸의 자리는 그대로라 어느 줄이든 2, 5, 8, 11월에서 시작한다 */
export const filledRows = (months) => months.filter((_, i) => months.slice(i - (i % ROW), i - (i % ROW) + ROW).some(({ pieces }) => pieces.length > 0));
