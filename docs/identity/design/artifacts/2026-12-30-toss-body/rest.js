// 첫 화면(?screen=home), 구매 전 확인(confirm), 공유 시트(save), 공유 그림(image), 목록(list). 문구는 가안이다.
import { TOPIC, cellKey, chapterSheep, crowd, glanceOf, glanceRows, told, picture, query, receivedProps, text, when } from "./parts.js";
import { flowKey, flowSign, glanceRow, monthDays } from "../2027-01-02-toss-year/figures.js";
import { specialOf } from "../2027-01-02-toss-days/special.js";
import { thumb } from "../2026-12-30-toss-story/draw.js";

const data = await fetch("/server/api/examples/new-year-report-me.json").then((response) => response.json());
const year = data.newYear, PRICE = "가격 표시"; // 가격은 저장소에 적지 않는다(D74)
const NAV = `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div>`;
const image = (name) => `<img src="/docs/identity/design/web/toss/story/img/${name}.webp" alt="">`;

function home() {
  const item = (title, words, figure) => `<li><h3 class="big">${title}</h3><p class="rest">${words}</p><div class="taste">${figure}</div></li>`;
  const today = "2027-01-02", special = specialOf(year, { today }), glance = glanceOf(year, today);
  const october = year.calendar.days.filter(({ date }) => date.startsWith("2027-10"));
  const sample = ["best", "promise", "tag-0"].map((id) => special.kinds.find((kind) => kind.id === id));
  return `${NAV}<main class="report"><header class="film front-page">${picture({ kind: "home" })}<h1 class="big">태어난 날로 읽는<br>나의 2027년</h1><p class="name">태어난 날과 성별만 알면 돼요. 2027년 2월 4일 입춘부터 1년을 사주로 읽어요.</p></header>
    <section><div class="text"><h2 class="big">이런 것을 알게 돼요</h2><p class="small quiet">1997년 4월에 태어난 가상 인물의 리포트예요.</p></div><ul class="tastes">
      ${item("특별한 날", "나에게만 드는 날을 많아야 네 가지 골라 드려요.", sample.map(special.row).join(""))}
      ${item("한 해를 한눈에", "힘이 붙는 달과 조심할 달부터 보여 드려요.", glanceRow(glance, year.months, today) + glanceRows(glance, undefined, flowSign))}
      ${item("잘 풀리는 날, 조심할 날", "잘 풀리는 날과 조심할 날을 날짜로 찾아요.", `<h4 class="name">10월</h4>${monthDays(october)}${cellKey()}`)}
      ${item("열두 달", "달마다 무엇에 힘을 쓸지 읽어요.", glanceRow(glance, year.months, today) + flowKey(year.months, glance, today))}
      ${item("일, 돈, 관계, 몸과 마음", "네 가지를 따로 풀어 드려요.", `<div class="four">${Object.entries(TOPIC).map(([topic, [name, ground]]) => `<div class="band ${["--sun", "--mint"].includes(ground) ? "on-ink" : ""}" style="--ground:var(${ground})"><p class="name">${name}</p>${chapterSheep(topic)}</div>`).join("")}</div><div class="passage"><p class="small quiet">'일'의 첫 단락이에요. 리포트에는 이런 글이 이어져요.</p>${told(year.topics.find(({ topic }) => topic === "work").paragraphs[0])}</div>`)}
    </ul></section>
    <section><div class="text"><p class="rest">가족이나 친구의 사주로도 볼 수 있어요.</p><h2 class="name">사기 전에 알아 둘 것</h2><ul class="bullets"><li>2029년 2월 4일까지 보관하고 그 뒤에는 지워요.</li><li>태어난 시간을 몰라도 볼 수 있어요.</li><li>내용에 문제가 있으면 환불을 신청할 수 있어요. 환불은 토스 앱의 구매내역에서 신청해요.</li><li>양과 스티커 그림은 생성형 AI로 그렸어요. 풀이 글도 AI로 써서 다듬은 것을 사주 계산에 맞춰 골랐어요.</li></ul></div></section>
  </main><div class="dock"><p class="price">한 편에 ${PRICE}</p><button class="btn fill">새로 보기</button></div>`;
}

function confirm() {
  const inside = [["cup", "힘이 붙는 때와 조심할 때"], ["certificate", "일, 돈, 관계, 몸과 마음"], ["clover", "열두 달, 잘 풀리는 날과 조심할 날"], ["gift", "나에게만 드는 특별한 날"]];
  return `${NAV}<main><header class="ask"><h1 class="display">엄마의 리포트가 맞나요?</h1><p class="price-big"><span class="name">가격</span><span class="big">${PRICE}</span></p></header>
    <div class="sheetcard"><div class="top"><p class="subtitle">엄마</p><button class="text-btn">고치기</button></div><p>양력 1964년 10월 3일, 오전 6시 20분</p><p>여성</p><p>한국에서 태어난 것으로 계산해요</p></div>
    <ul class="holds">${inside.map(([prop, words]) => `<li>${image(prop)}<span class="name">${words}</span></li>`).join("")}</ul>
    <div class="sheetcard"><h2 class="subtitle">2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요</h2><p>${query.has("late") ? "오늘 사면 앞으로 88일을 하루하루 볼 수 있어요. 지나온 달은 짧게 돌아봐요." : "지금 사면 366일을 모두 볼 수 있어요."}</p></div>
    <div class="sheetcard"><h2 class="subtitle">2029년 2월 4일까지 보관해요</h2><p>그 뒤에는 지워요. 파일로 내려받으면 계속 볼 수 있어요.</p></div>
    <div class="sheetcard stack"><p>결제하면 바로 리포트를 만들기 시작해요. 그 뒤에는 청약철회가 제한될 수 있어요. 내용에 문제가 있으면 환불을 신청할 수 있어요.</p><p>환불은 토스 앱의 구매내역에서 신청해요.</p><p>미성년자가 부모님 같은 법정대리인의 동의 없이 구매하면, 본인이나 법정대리인이 계약을 취소할 수 있어요.</p></div>
  </main><div class="dock yield"><p class="note above">결제한 뒤에는 청약철회가 제한될 수 있어요.</p><button class="btn fill">${PRICE} 결제하기</button></div>`;
}

const share = () => `<div class="picture film"><div class="sheep-stage">${picture({ kind: "share", props: receivedProps(year) })}</div><p class="hero">${text(year.theme.title)}</p><p class="subtitle">2027년 운세가 거의 같은 사람은<br>${crowd(year.rarity)}이에요</p><p class="note">태어날 수 있는 날로 어림한 수예요</p><p class="note source">토스에서 보는 2027 신년 리포트</p><p class="note">양 그림은 생성형 AI로 그렸어요</p></div>`;
const save = () => `<div class="scrim"><div class="sheet" role="dialog" aria-labelledby="t"><div class="sheet-top"><h2 class="title" id="t">내려받기와 공유</h2><button class="text-btn">닫기</button></div>
  <section class="give"><div><h3 class="subtitle">리포트 전체 파일</h3><p>PDF 한 개로 저장하고, 보관 기한이 지나도 볼 수 있어요. 이름과 사주 여덟 글자가 들어가요. 태어난 날짜는 적지 않지만 여덟 글자로 짐작할 수 있으니, 보낼 사람을 골라 주세요.</p></div><button class="btn fill">파일로 내려받기</button></section>
  <section class="give"><div><h3 class="subtitle">공유할 그림</h3><p>아래 그림이 그대로 저장돼요. 이름과 태어난 날은 없어요.</p></div><div style="width:360px;height:450px;zoom:.78;margin:0 auto">${share()}</div><button class="btn soft">그림 저장하기</button></section>
  <section class="give"><p class="wide">짧은 글과 토스 링크를 보내요. 그림은 따라가지 않아요. 링크를 열면 이 앱의 첫 화면이 나오고, 내 리포트는 보이지 않아요.</p><button class="btn soft">글과 링크 공유하기</button></section></div></div>`;

function list() {
  const row = (name, pose, label, { theme, open = false, remove = true } = {}) => `<div class="row"><${open ? "button" : "div"} class="open">${thumb(pose)}<span class="words"><span><span class="subtitle">${name}의 2027년</span>${when(theme, () => `<span class="theme">${theme}</span>`)}<span class="note">12월 29일에 샀어요</span></span>${open ? "" : `<span class="tag">${label}</span>`}</span></${open ? "button" : "div"}><div class="row-foot">${when(open, () => `<button class="btn ink">${label}</button>`)}${when(remove, () => `<button class="faint-link">지우기</button>`)}</div></div>`;
  return `${NAV}<main class="page"><h1 class="display">내 리포트</h1><p class="note">2029년 2월 4일까지 보관해요. 그 뒤에도 보려면 파일로 내려받아 주세요.</p><div>
    ${row("아버지", "nap", "만드는 중", { remove: false })}${row("지민", "front", "읽기", { theme: "하고 싶은 말을 꺼내는 해", open: true })}${row("엄마", "front", "읽기", { theme: "이름을 걸고 나서는 해", open: true })}${row("가나다라마바사아자차", "back", "다시 만들기")}</div></main><div class="dock"><button class="btn fill">새로 보기</button></div>`;
}
document.body.innerHTML = { home, confirm, save, list, image: share }[query.get("screen") ?? "home"]();
document.body.dataset.ready = "yes";
