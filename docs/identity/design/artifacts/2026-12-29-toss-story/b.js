// B안: 장면 하나가 일력 한 장. 특별한 날은 날짜 차례로 놓아 뜯을수록 한 해가 지나간다.
const firstDate = (scene) => scene.date ?? scene.trip?.start ?? scene.label?.dates?.[0] ?? scene.label?.range?.[0] ?? "2027-02-04";
const dated = scenes.filter((scene) => ["label", "trip", "best"].includes(scene.kind)).sort((a, b) => firstDate(a).localeCompare(firstDate(b)));
scenes.splice(scenes.findIndex((scene) => dated.includes(scene)), dated.length, ...dated);
const numeral = (date) => { const sunday = utc(date).getUTCDay() === 0; return `<p class="date" style="${sunday ? "--ink:#a8412f" : ""}"><small>${utc(date).getUTCMonth() + 1}월</small>${utc(date).getUTCDate()}</p>`; };
const PICTURE = {
  open: () => `<p class="date"><small>丁未</small>2027</p>`.replace('class="date"', 'class="date" style="font-size:6.5rem"'),
  title: () => numeral("2027-02-04"),
  flow: () => `<svg class="icon" viewBox="0 0 240 150" aria-hidden="true">${year.months.map((month, m) => `<rect x="${m * 20 + 2}" y="${{ good: 10, neutral: 50, caution: 90 }[month.flow]}" width="16" height="40" rx="3" fill="${month.flow === "good" ? "#b28646" : month.flow === "neutral" ? "#cfccc4" : "#747570"}"/><text x="${m * 20 + 10}" y="148" font-size="11" text-anchor="middle" fill="#2b2b2a">${utc(month.start).getUTCMonth() + 1}</text>`).join("")}</svg>`,
  count: () => `<p class="date">${goodDays}</p>`,
  label: ({ label: mark }) => `${icon(mark, 220, 160)}<div class="days">${(mark.dates ?? mark.range ?? []).map((date) => `<span>${utc(date).getUTCMonth() + 1}.${utc(date).getUTCDate()}</span>`).join(mark.range ? "~" : "")}</div>`,
  trip: ({ trip }) => numeral(trip.start),
  best: ({ date }) => numeral(date),
  rarity: () => `<p class="date" style="font-size:7rem">1<small>${year.rarity.oneIn.toLocaleString("ko")}명 가운데</small></p>`,
  end: () => "",
};
function show(scene, from) {
  const old = $(".leaf:not(.torn)"), leaf = `<article class="leaf">${words(scene).replace('class="enter"', "")}${scene.kind === "end" ? endWords() : PICTURE[scene.kind](scene)}</article>`;
  if (!old) $(".scene").innerHTML = `<div class="pad"></div>`;
  $(".pad").insertAdjacentHTML("afterbegin", leaf);
  if (!old) return;
  if (at > from && !STILL) { old.classList.add("torn"); old.addEventListener("animationend", () => old.remove()); } else old.remove();
}
start();
