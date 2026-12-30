// 앞 시안(돈 화면, 구매 뒤, 내려받기)에 양과 스티커를 얹는다. 글과 순서는 앞 시안 그대로다.
import { pictureOf } from "../../web/toss/story/picture.js";
import { PROPS, propOf, stickers, thumb } from "./draw.js";

const query = new URLSearchParams(location.search), screen = query.get("screen");
const $ = (selector) => document.querySelector(selector);
const picture = (values, moving) => `<div class="sheep-stage">${stickers(pictureOf(values), moving)}</div>`;
const still = query.has("still");

const cover = $("header.cover");
if (cover) {
  cover.insertAdjacentHTML("beforebegin", `<header class="film opening">${picture({ kind: "home" }, !still)}${cover.querySelector("h1").outerHTML}</header>`);
  cover.querySelector("h1").remove();
}
const making = $("main.cover.full");
if (making) {
  document.body.classList.add("film");
  making.classList.add("waiting");
  const box = making.querySelector("div:has(>.lines)");
  if (box) box.outerHTML = picture({ kind: "making" }, !still);
}
const POSE = { 읽기: "front", "만드는 중": "nap" };
document.querySelectorAll(".row").forEach((row) => { row.querySelector(".thumb").outerHTML = thumb(POSE[row.querySelector(".go,.tag").textContent] ?? "back"); });
document.querySelectorAll(".leaf").forEach((leaf, i) => { leaf.classList.add("film"); leaf.innerHTML = thumb(i ? "jump" : "front"); });
if ($(".picture")) {
  const { newYear: { tags, specialDays } } = await fetch(`/server/api/examples/new-year-report-${query.get("who") ?? "me"}.json`).then((r) => r.json());
  const props = [...tags.slice(0, Number(query.get("tags") ?? 4)).map(propOf), specialDays.trip && PROPS.trip, specialDays.best && PROPS.best].filter(Boolean);
  document.querySelectorAll(".picture").forEach((one) => { one.classList.add("film"); one.querySelectorAll(".lines").forEach((line) => line.remove()); one.insertAdjacentHTML("afterbegin", picture({ kind: "share", props }, false)); });
}
document.body.dataset.ready = screen;
