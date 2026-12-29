// 시안이 함께 쓰는 것. 글은 자리의 크기를 보려는 가안이고 문구는 writing이 정한다.
const query = new URLSearchParams(location.search);
const screen = query.get("screen") ?? document.body.dataset.first, state = query.get("state") ?? "";
const is = (...names) => names.includes(state);
const when = (condition, markup) => (condition ? markup : "");
const PRICE = "가격 표시";
const mail = `<a class="mail" href="mailto:support@myungli-diary.app">support@myungli-diary.app</a>`;
const nav = `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div>`;
const PLAIN = "c".repeat(366); // 등급을 아직 모르는 무늬
const row = ({ name, date, days, label = "읽기", note = "", remove = false }) => {
  const thumb = `<span class="thumb">${wheel(days)}</span>`;
  const words = `<span><span class="subtitle">${name}의 2027년</span><br><span class="note">${date}에 샀어요</span></span>`;
  const openable = label !== "환불됨";
  return `<div class="row"><${openable ? "button" : "div"} class="open">${thumb}<span class="words">${words}<span class="${label === "읽기" ? "go" : "tag"}">${label}</span></span></${openable ? "button" : "div"}>
    ${when(note, `<p class="note">${note}</p>`)}${when(remove, `<button class="text-btn">지우기</button>`)}</div>`;
};

/** 표본을 받아 screens[screen]의 화면을 그린다. */
async function draw(screens) {
  const people = await (await fetch("../../web/toss/sample_days.json")).json();
  document.body.innerHTML = screens[screen](people);
}
