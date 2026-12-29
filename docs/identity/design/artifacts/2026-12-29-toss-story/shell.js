// 첫머리의 넘기기. 저절로 넘어가지 않는다. 화면을 누르기, 밀기, 아래 두 버튼, 방향키가 같은 일을 한다.
const app = document.querySelector(".story");
app.innerHTML = `<div class="bars" aria-hidden="true">${scenes.map(() => "<i></i>").join("")}</div>
  <div class="top"><span class="where" aria-live="polite"></span><button class="skip">건너뛰고 글로 읽기</button></div>
  <div class="scene"></div>
  <div class="foot"><button class="prev">이전</button><button class="next">다음</button></div>`;
const $ = (selector) => app.querySelector(selector);
let at = 0;

const words = (scene) => `<div class="enter">${scene.over ? `<p class="over">${scene.over}</p>` : ""}<h1 class="big ${/\d/.test(scene.title) && scene.kind !== "open" && scene.kind !== "end" ? "num" : ""}" tabindex="-1">${scene.title}</h1>${scene.line ? `<p class="line">${scene.line}</p>` : ""}${scene.label && !scene.label.whole ? `<p class="sr">${(scene.label.dates ?? scene.label.range).map(md).join(scene.label.range ? "부터 " : ", ")}</p>` : ""}</div>`;
const endWords = () => `<ul class="tags">${LABELS.map((label, n) => `<li style="--n:${n};--ground:${GROUND[label.family]}">${icon(label, 48, 80)}<span><b>${label.name}</b><small>${HOWMANY(label)}, ${label.oneIn}명 중 1명</small></span></li>`).join("")}
  ${best ? `<li style="--n:${LABELS.length}" class="day"><b class="date">${md(best.date)}</b><span>가장 좋은 날</span></li>` : ""}${trip ? `<li style="--n:${LABELS.length + 1}" class="day"><b class="date">${md(trip.start)}부터</b><span>${DIRECTION[trip.direction][0]}으로 여행</span></li>` : ""}</ul><div class="after"><button class="keep">그림으로 저장</button><button class="again">처음부터 다시 보기</button></div>`;

function go(to) {
  if (to >= scenes.length) return read();
  const from = at;
  at = Math.max(0, to);
  const scene = scenes[at];
  document.body.dataset.kind = scene.kind;
  const [ground, tone] = scene.label ? [GROUND[scene.label.family]] : SCENE[scene.kind];
  document.body.style.setProperty("--ground", ground);
  document.body.classList.toggle("light", tone === "light");
  app.querySelectorAll(".bars i").forEach((bar, i) => bar.classList.toggle("on", i <= at));
  $(".where").textContent = `${at + 1} / ${scenes.length}`;
  $(".prev").disabled = at === 0;
  $(".next").textContent = at === scenes.length - 1 ? "리포트 읽기" : "다음";
  show(scene, from);
  $(".big")?.focus({ preventScroll: true }); // 화면 낭독기가 새 장면의 제목부터 읽는다
}
const read = () => (location.href = `report.html${location.search}`);

$(".next").onclick = () => go(at + 1);
$(".prev").onclick = () => go(at - 1);
$(".skip").onclick = read;
let down = null, moved = false;
$(".scene").addEventListener("pointerdown", (event) => { down = event.clientX; moved = false; });
$(".scene").addEventListener("pointerup", (event) => {
  if (down === null) return;
  const slide = event.clientX - down;
  moved = Math.abs(slide) > 40;
  down = null;
  if (moved) go(at + (slide < 0 ? 1 : -1));
});
$(".scene").addEventListener("click", (event) => {
  if (moved) return;
  if (event.target.closest(".again")) return go(0);
  if (event.target.closest(".keep")) return (location.href = `share.html${location.search}`);
  if (event.target.closest("button")) return;
  go(at + (event.clientX < innerWidth / 3 ? -1 : 1));
});
addEventListener("keydown", (event) => { if (event.key === "ArrowRight") go(at + 1); if (event.key === "ArrowLeft") go(at - 1); });
const start = () => go(Number(query.get("at") ?? 0));
