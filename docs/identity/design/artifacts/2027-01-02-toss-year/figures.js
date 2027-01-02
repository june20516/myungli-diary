// 기간을 그리는 나머지 그림. 모두 같은 칸을 쓴다: 달 칸(흐름과 눈여겨볼 달), 해 칸(10년), 날짜 표(등급)
import { boardOf, runsOf } from "../../web/toss/board/board.js";
import { FLOW, at, monthOf, range, text, when } from "../2026-12-30-toss-body/parts.js";
import { cells } from "../2027-01-02-toss-days/special.js";

const KIND = { good: "잘 풀리는 달", busy: "챙길 것이 많은 달", caution: "서두르지 않으면 좋은 달" };
const REST_KIND = { good: "몸이 가벼운 달", busy: "머리가 바쁜 달", caution: "몸을 아끼면 좋은 달" };

/** 달 칸 열둘. toneOf가 good, fair, busy, caution을 내면 칠하고 아니면 빈 칸이다 */
export const monthRow = (months, toneOf, today = "") => `<div class="month-cells ribbon" aria-hidden="true">${months.map((month) => `<i class="${toneOf(month) ?? ""}${month.end < today ? " gone" : ""}">${monthOf(month.start)}</i>`).join("")}</div>`;
const sign = (tone, words) => `<span class="sign"><i class="month-sign ${tone}"></i>${words}</span>`;
/** 달의 흐름을 글 앞에 적을 때도 같은 칸을 쓴다 */
export const flowSign = (flow, words = FLOW[flow]) => `<p class="name small">${flow === "neutral" ? words : sign(flow, words)}</p>`;
/** 달 하나의 표시. 한눈에, 열두 달, 첫 화면, 파일이 모두 이 값을 쓴다(AQ12-R7). 지난 달에는 표시가 없다 */
export const monthFlow = ({ start, flow }, glance) => (glance.months.some((one) => one.start === start) ? "good" : flow === "good" ? "fair" : flow);
/** 칸에 그리는 표시. 끝난 달은 표시만 없고 이름은 그대로다(AQ12-WB1) */
export const monthTone = (month, glance, today) => (month.end < today ? "neutral" : monthFlow(month, glance));
export const glanceRow = (glance, months, today) => monthRow(months, (month) => monthTone(month, glance, today), today);
/** 달 하나의 날짜 달력. 달이 바뀌는 날에는 달 이름을, 특별한 날에는 그 소품을 둔다 */
export function monthDays(days, propsOn = () => "") {
  const one = ({ date, luckLevel }, i) => {
    const props = propsOn(date), label = i && date.endsWith("-01") ? `<small>${monthOf(date)}월</small>` : "";
    return `<span class="d-${luckLevel}">${label}${at(date).getUTCDate()}${when(props, () => `<b class="props">${props}</b>`)}</span>`;
  };
  return `<div class="days7" aria-hidden="true">${[..."일월화수목금토"].map((name) => `<small>${name}</small>`).join("")}${"<b></b>".repeat(at(days[0].date).getUTCDay())}${days.map(one).join("")}</div>`;
}
/** 표시는 한 벌, 말은 곁에 있는 것의 이름이다(AQ14-R3). 달 칸 아래와 날짜 달력 아래에 둔다 */
const keyOf = (names) => `<p class="key small">${Object.entries(names).map(([tone, words]) => sign(tone, words)).join("")}</p>`;
export const monthKey = () => keyOf({ good: "가장 힘이 붙음", fair: "힘이 붙음", caution: "조심" });
export const dayKey = () => keyOf({ good: "아주 잘 풀림", fair: "잘 풀림", caution: "조심" });

/** 주제의 달은 검정으로만 그린다. 빨강과 파랑은 한 해의 흐름과 하루의 흐름에만 쓴다(AQ12-R11) */
const TOPIC_TONE = { good: "topic-good", busy: "topic-busy", caution: "topic-caution" };
export const topicRow = ({ notableMonths }, months) => monthRow(months, ({ start }) => TOPIC_TONE[notableMonths.find((one) => one.start === start)?.kind]);
export const notable = (topic, month) => `<div class="when-row"><p class="small name">${sign(TOPIC_TONE[month.kind], (topic === "rest" ? REST_KIND : KIND)[month.kind])}</p><p class="big">${range(month)}</p>${when(month.text, () => `<p class="rest">${text(month.text)}</p>`)}</div>`;

/** 10년도 같은 칸이다. 지난 해는 줄을 긋고 올해만 먹색 */
export const decadeCells = ({ startYear }) => `<div class="month-cells ribbon years" aria-hidden="true">${Array.from({ length: 10 }, (_, k) => startYear + k).map((year) => `<i class="${year === 2027 ? "now" : year < 2027 ? "gone" : ""}">${String(year).slice(2)}</i>`).join("")}</div><p class="name">${startYear}년 ~ ${startYear + 9}년, 2027년은 ${2027 - startYear + 1}년째</p>`;

/** 등급의 날짜. 특별한 날과 같은 판에 숫자와 요일을 적는다 */
export function gradeBoard(days, level, from, today) {
  const runs = days.filter((one) => one.date >= from && one.luckLevel === level).map(({ date }) => ({ start: date, end: date }));
  const date = ({ days: number, weekdays, end }) => `<span class="${end < today ? "past" : ""}">${number}<small>(${weekdays[0].name})</small></span>`;
  return `<div class="board grades g-${level}">${cells(boardOf(from, [{ id: level, runs }]), ({ pieces }) => `<div class="grade-days">${pieces.map(date).join("") || '<span class="none">없음</span>'}</div>`)}</div>`;
}
