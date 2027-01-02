// 첫머리 시안. ?who=me|mom, ?tags=0~4(없으면 견본 그대로), ?at=장면, ?still(움직임 끔)
import { startFilm } from "../../web/toss/story/film.js";
import { calmOf, pictureOf, posesOf } from "../../web/toss/story/picture.js";
import { PROPS, propOf, stickers } from "./draw.js";
import { glanceOf, spanName } from "../2026-12-30-toss-body/parts.js";
import { specialOf } from "../2027-01-02-toss-days/special.js";

const query = new URLSearchParams(location.search);
const example = await fetch(`/server/api/examples/new-year-report-${query.get("who") ?? "me"}.json`).then((r) => r.json());
const { name, newYear: year } = example;
if (query.has("nospecial")) Object.assign(year, { specialDays: {}, tags: [] }); // 2028년 2월 초에 만든 리포트
const tags = year.tags.slice(0, Number(query.get("tags") ?? 4));

const all = ({ segments }) => segments.map(({ text }) => text).join("").trim();
const first = ({ segments, leadCount = 1 }) => segments.slice(0, leadCount).map(({ text }) => text).join("").trim();
const parts = (date) => date.split("-").map(Number);
const day = (date) => `${parts(date)[1]}월 ${parts(date)[2]}일`;
const weekday = (date) => `${"일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()]}요일`;
const DIRECTION = { n: "북쪽", e: "동쪽", s: "남쪽", w: "서쪽", sw: "남서쪽" };

if (query.has("nobest")) delete year.specialDays.best; // 가장 좋은 날이 없는 리포트(AQ10-R4)
const { best, trip, promise } = year.specialDays;
// 본문과 같은 이름, 같은 꼴의 날짜(AQ12)
const special = specialOf({ ...year, tags }, { today: query.get("today") ?? "2027-01-02" }), kindOf = (id) => special.kinds.find((kind) => kind.id === id);
const poses = posesOf(tags.map(({ kind }) => PROPS.sheep[kind]), PROPS.others);
// 한눈에와 같은 값과 이름(server가 고른다. 시안에서는 parts.js의 glanceOf). 여럿이면 모두
const { good, caution, bestDay, goodLabel, cautionLabel } = glanceOf(year, query.get("today") ?? "2027-01-02");
const months = [
  good.length ? [goodLabel, good.map(spanName).join(", "), "good"] : [`남은 날 가운데 가장 좋은 날`, day(bestDay.date)],
  caution.length && [cautionLabel, caution.map(spanName).join(", "), "caution"],
].filter(Boolean);
const ESTIMATE = "실제로 센 수가 아니라, 태어날 수 있는 날로 어림한 값이에요.";
/** 어림값이라는 한마디는 비율이 처음 나오는 이름표와 비율 장면에만 둔다(AQ13-R7) */
const firstRare = tags.findIndex(({ rarity }) => rarity?.oneIn >= 5);
const scenes = [
  { kind: "open", title: `${name}의<br>2027년`, line: "2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요." },
  { kind: "theme", over: "2027년 정미년", title: all(year.theme.title), line: first(year.headline), long: true },
  ...tags.map((tag, i) => ({ kind: "tag", calm: calmOf("tag", i), prop: propOf(tag), sheep: poses[i], count: tag.allPeriods?.length > 1 && special.isOne(kindOf(`tag-${i}`)) ? 0 : tag.count?.value, over: special.isOne(kindOf(`tag-${i}`)) ? "" : special.whenOf(kindOf(`tag-${i}`)), title: kindOf(`tag-${i}`).title, long: true, dates: kindOf(`tag-${i}`).whole ? [] : special.shortDates(kindOf(`tag-${i}`)), line: first(tag.text), rare: tag.rarity?.oneIn >= 5 && `약 ${tag.rarity.oneIn}명 중 1명에게만 있어요`, estimate: i === firstRare && ESTIMATE })),
  promise && { kind: "tag", prop: PROPS.promise, sheep: "note", calm: calmOf("tag", tags.length), count: 0, over: special.whenOf(kindOf("promise")), title: kindOf("promise").title, long: true, dates: special.shortDates(kindOf("promise")), line: first(promise.text) },
  trip && { kind: "trip", prop: PROPS.trip, direction: trip.direction, over: "여행 가기 좋은 날", title: special.dateText(trip), line: first(trip.text) },
  best && { kind: "best", prop: PROPS.best, weekday: weekday(best.date), over: "2027년에 가장 좋은 날", title: special.dateText({ start: best.date, end: best.date }), line: first(best.text) },
  year.rarity && { kind: "rarity", over: "같은 2027년을 만나는 사람", title: `약 ${year.rarity.oneIn.toLocaleString("ko")}명 중 1명`, estimate: ESTIMATE },
  { kind: "end", props: [...tags.map(propOf), promise && PROPS.promise, trip && PROPS.trip, best && PROPS.best].filter(Boolean), title: "이제 글로 읽어 볼까요?", long: true, months, line: "까닭과 나머지 날은 리포트에 있어요." },
].filter(Boolean);

let at = Number(query.get("at") ?? 0), moving = !query.has("still") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.querySelector("main"), $ = (selector) => root.querySelector(selector);
let film = null;
function run() {
  film?.stop();
  // 멈출 때는 canvas를 지워 CSS의 멈춘 막이 보이게 한다
  $(".film").innerHTML = moving ? "<canvas></canvas>" : "";
  film = moving ? startFilm($("canvas")) : null;
  if (!film) $(".film").innerHTML = "";
}
function show() {
  const { over, title, months = [], calm, dates = [], line, rare, estimate, long, ...values } = scenes[at], last = at === scenes.length - 1;
  $(".steps").innerHTML = scenes.map((_, i) => `<i class="${i <= at ? "done" : ""}"></i>`).join("");
  $(".motion").textContent = moving ? "움직임 끄기" : "움직임 켜기";
  $(".stage").innerHTML = stickers(pictureOf(values), moving);
  $(".story-words").innerHTML = `${over ? `<p class="over">${over}</p>` : ""}<h1 tabindex="-1" class="${long ? "long" : ""}">${title}</h1>${dates.length ? `<p class="dates">${dates.map((one) => `<span>${one}</span>`).join("")}</p>` : ""}${months.length ? `<p class="two-months-big">${months.map(([label, name, flow]) => `<span>${flow ? `<i class="month-sign ${flow}"></i>` : ""}${label}<b>${name}</b></span>`).join("")}</p>` : ""}${line ? `<p class="line">${line}</p>` : ""}${rare ? `<p class="rare">${rare}</p>` : ""}${estimate ? `<p class="estimate">${estimate}</p>` : ""}`;
  $(".story-foot").innerHTML = `${at ? `<button data-to="${last ? 0 : at - 1}">${last ? "처음부터 다시 보기" : "이전"}</button>` : ""}<button class="go" data-to="${Math.min(at + 1, scenes.length - 1)}">${last ? "리포트 읽기" : "다음"}</button>`;
  $(".film").style.setProperty("--calm", calm ?? calmOf(values.kind));
  film?.show(at, calm ?? calmOf(values.kind));
}
root.innerHTML = `<div class="film" aria-hidden="true"></div><div class="story-top"><div class="steps" role="img"></div><div class="story-tools"><button class="motion"></button><button class="skip">건너뛰고 글로 읽기</button></div></div><div class="story-scene"><div class="stage"></div><div class="story-words"></div></div><div class="story-foot"></div>`;
root.addEventListener("click", ({ target }) => { if (target.dataset.to) { at = Number(target.dataset.to); show(); } });
$(".motion").onclick = () => { moving = !moving; run(); show(); };
$(".skip").onclick = () => { at = scenes.length - 1; show(); };
run(); show();
document.body.dataset.scenes = scenes.length;
