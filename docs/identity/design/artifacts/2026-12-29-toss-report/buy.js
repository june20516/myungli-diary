// 첫 화면, 입력, 구매 전 확인 시안. 주소의 screen과 state로 고른다. 글은 자리의 크기를 보려는 가안이고 문구는 writing이 정한다.
const query = new URLSearchParams(location.search);
const screen = query.get("screen") ?? "home", state = query.get("state") ?? "first";
const is = (...names) => names.includes(state);
const when = (condition, markup) => (condition ? markup : "");
const PRICE = "가격 표시";
const mail = `<a class="mail" href="mailto:support@myungli-diary.app">support@myungli-diary.app</a>`;
const nav = `<div class="nav"><span>신년 리포트</span><span>⋯ ✕</span></div>`;
// 견본 1판(1997년 4월생)의 달의 흐름. 시작하는 달과 a 좋음, c 보통, d 조심
const FLOW = [[2, "a"], [3, "a"], [4, "d"], [5, "c"], [6, "c"], [7, "d"], [8, "c"], [9, "c"], [10, "c"], [11, "a"], [12, "a"], [1, "c"]];
const octoberOf = (days) => { const from = (Date.UTC(2027, 9, 1) - Date.UTC(2027, 1, 4)) / 864e5; return days.slice(from, from + 31); };

const row = (name, date, days) => `<button class="row"><span class="thumb">${wheel(days)}</span><span><span class="subtitle">${name}의 2027년</span><br><span class="note">${date}에 샀어요</span></span><span class="go">읽기</span></button>`;

function home(people) {
  const [me, mother] = people;
  return `${nav}<main>
  ${when(is("resume"), `<div class="banner" role="status"><h2 class="subtitle">결제한 리포트가 기다리고 있어요</h2><p style="margin-top:6px">사주만 넣으면 바로 만들어요. 다시 결제하지 않아요.</p><button class="btn fill">이어서 만들기</button></div>`)}
  <header class="cover"><h1 class="hero">태어난 날로 읽는<br>2027년의 366일</h1>
    <div id="sample" class="draw">${wheel(me.days)}</div>
    <p class="note" style="text-align:center;margin-top:12px">점 하나가 하루예요. 밝은 금빛일수록 잘 풀리는 날이에요.</p>
    <div class="people" role="group" aria-label="다른 사람의 예시">${people.slice(0, 3).map((p, i) => `<button data-i="${i}" aria-pressed="${!i}">${+p.born.slice(0, 4)}년 ${+p.born.slice(5, 7)}월생</button>`).join("")}</div>
  </header>
  <section style="margin-top:28px"><p class="read">이름과 생년월일시를 넣으면 올해의 일, 돈, 관계와 열두 달을 한 편으로 읽어요.</p></section>
  ${when(is("has-reports"), `<section><div style="display:flex;justify-content:space-between;align-items:center"><h2 class="title">내 리포트</h2><button class="text-btn">모두 보기</button></div><div style="margin-top:8px">${row("지민", "12월 29일", me.days)}${row("엄마", "12월 29일", mother.days)}</div></section>`)}
  ${when(is("load-failed"), `<div class="banner" role="status"><p>내 리포트를 불러오지 못했어요. 산 리포트는 그대로 있어요.</p><button class="btn soft">다시 불러오기</button></div>`)}
  <section><h2 class="title">리포트에 담긴 것</h2><p class="note" style="margin-top:6px">1997년 4월생의 리포트에서 가져온 예시예요.</p><ul class="inside">
    <li><h3 class="subtitle">올해를 말하는 한 문장</h3><p class="read-s">하고 싶은 일도 돈 들어갈 일도 함께 늘어나는 해예요.</p></li>
    <li><h3 class="subtitle">열두 달의 흐름</h3><p class="read-s">11월, 첫추위에 오히려 힘이 나는 달이에요.</p><div class="months" aria-hidden="true">${FLOW.map(([month, flow]) => `<span class="fl-${flow}">${month}</span>`).join("")}</div></li>
    <li><h3 class="subtitle">하루하루 달력</h3><p class="read-s">366일 가운데 78일이 잘 풀리는 날이에요.</p><div class="mini" aria-hidden="true">${"<span></span>".repeat(5)}${[...octoberOf(me.days)].map((l, i) => `<span class="lv-${l}">${i + 1}</span>`).join("")}</div></li>
    <li><h3 class="subtitle">올해 가장 좋은 날</h3><p class="read-s">10월 24일 일요일, 식사 자리나 축하 모임을 잡기 좋아요.</p></li>
    <li><h3 class="subtitle">같은 2027년을 만나는 사람</h3><p class="read-s">약 800명 중 1명이에요.</p></li></ul></section>
  <section><p class="read">가족이나 친구의 사주로도 볼 수 있어요. 이름을 넣으면 그 이름으로 불러요.</p></section>
  <section><h2 class="subtitle">사기 전에 알아 둘 것</h2><ul class="bullets" style="margin-top:12px">
    <li>2029년 2월 4일까지 보관하고 그 뒤에는 지워요. 파일로 내려받으면 계속 볼 수 있어요.</li><li>태어난 시간을 몰라도 볼 수 있어요.</li><li>사면 바로 만들기 시작해서 그 뒤에는 환불이 어려울 수 있어요. 내용에 문제가 있으면 환불받을 수 있어요.</li><li>사주로 읽는 한 해 풀이예요. 큰 결정에는 다른 정보도 함께 살펴보면 좋아요.</li><li>궁금한 점은 메일로 물어봐 주세요.<br>${mail}</li></ul>
    <div class="legal" style="margin-top:8px"><a href="#">이용약관</a><a href="#">개인정보 처리방침</a></div></section>
  </main><div class="dock"><p class="price">한 편에 ${PRICE}</p><button class="btn fill">새로 보기</button></div>`;
}

const error = (condition, id, text) => when(condition, `<p class="error" id="${id}">${text}</p>`);
function birth() {
  const bad = is("invalid"), young = is("too-young"), filled = is("filled", "abroad", "lunar"), unknown = is("time-unknown");
  const value = (text) => (filled || unknown ? `value="${text}"` : "");
  return `${nav}<main><form class="form"><h1 class="display">누구의 2027년을 볼까요?</h1>
  ${when(is("resume"), `<p style="margin-top:12px">이미 결제했어요. 사주만 다시 넣으면 리포트를 만들어요.</p>`)}
  <div class="field"><label class="label" for="n">부를 이름</label><input class="input" id="n" placeholder="지민" ${value("엄마")} aria-invalid="${bad}">${error(bad, "ne", "부를 이름을 넣어 주세요.")}<p class="note under">리포트에서 이 이름으로 불러요. 별명이나 '엄마'도 괜찮아요.</p></div>
  <fieldset class="field"><legend class="label">생년월일</legend><div class="pick"><label><input type="radio" name="c" ${when(!is("lunar"), "checked")}><span>양력</span></label><label><input type="radio" name="c" ${when(is("lunar"), "checked")}><span>음력</span></label></div>
    <input class="input" style="margin-top:8px" inputmode="numeric" aria-label="생년월일" placeholder="19640512" ${bad ? 'value="19640231"' : young ? 'value="20190305"' : value("19641003")} aria-invalid="${bad || young}">
    ${when(is("lunar"), `<label class="check"><input type="checkbox"><i></i>윤달이에요</label>`)}
    ${when(filled || unknown, `<p class="echo">${is("lunar") ? "음력" : "양력"} 1964년 10월 3일</p>`)}${error(bad, "de", "1964년 2월에는 31일이 없어요. 날짜를 다시 확인해 주세요.")}${error(young, "ye", "만 14세가 되지 않은 사람의 리포트는 만들 수 없어요.")}</fieldset>
  <div class="field"><label class="label" for="t">태어난 시간</label><input class="input" id="t" inputmode="numeric" placeholder="0620" ${unknown ? "disabled" : filled ? 'value="0620"' : ""}>
    ${when(filled, `<p class="echo">오전 6시 20분</p>`)}<label class="check"><input type="checkbox" ${when(unknown, "checked")}><i></i>시간을 몰라요</label>
    ${when(unknown, `<p class="note">시간을 몰라도 볼 수 있어요. 태어난 시간으로 보는 기둥을 빼고 풀어요.</p>`)}</div>
  <fieldset class="field"><legend class="label">성별</legend><div class="pick"><label><input type="radio" name="g" ${when(filled || unknown, "checked")}><span>여성</span></label><label><input type="radio" name="g"><span>남성</span></label></div>${error(bad, "ge", "성별을 골라 주세요.")}<p class="note under">10년마다 바뀌는 흐름의 방향을 정할 때 써요.</p></fieldset>
  <div class="field">${is("abroad") ? `<p class="label">태어난 곳</p><p class="subtitle">미국 뉴욕</p><div style="display:flex;flex-wrap:wrap;gap:0 20px"><button type="button" class="text-btn">태어난 곳 바꾸기</button><button type="button" class="text-btn">한국에서 태어났어요</button></div>` : `<p class="note">한국에서 태어난 것으로 계산해요.</p><button type="button" class="text-btn">한국 밖에서 태어났어요</button>`}</div>
  <p class="note" style="margin-top:28px">넣은 정보는 리포트를 만들고 다시 보는 데 써요. 리포트를 지우면 함께 지워요.</p></form></main>
  <div class="dock"><button class="btn fill">다음</button></div>`;
}

function confirm() {
  const blocked = is("price-loading", "price-failed", "update-app", "unsupported");
  const notice = { "price-failed": ["가격을 불러오지 못했어요. 가격을 확인한 뒤에 결제할 수 있어요.", "가격 다시 불러오기"], "update-app": ["토스 앱을 업데이트하면 살 수 있어요. 끊긴 결제를 이어 주는 기능이 새 버전에 있어요.", "토스 앱 업데이트"], unsupported: ["이 기기나 계정에서는 살 수 없어요. 한국 App Store나 Google Play 계정으로 바꾸면 살 수 있어요."], "not-paid": ["결제되지 않았어요. 다시 결제할 수 있어요."], ticket: ["이미 결제했어요. 돈을 다시 내지 않아요."] }[state];
  return `${nav}<main><header class="cover" style="text-align:left"><h1 class="display">엄마의 리포트가 맞나요?</h1><div style="max-width:200px;margin:auto">${wheel("c".repeat(366))}</div></header>
  <div class="sheetcard" style="margin-top:16px"><div class="top"><p class="subtitle">엄마</p><button class="text-btn">고치기</button></div><p>양력 1964년 10월 3일, 오전 6시 20분</p><p>여성</p><p>한국에서 태어난 것으로 계산해요</p></div>
  <div class="sheetcard"><h2 class="subtitle">2029년 2월 4일까지 보관해요</h2><p style="margin-top:6px">그 뒤에는 지워요. 파일로 내려받으면 계속 볼 수 있어요.</p></div>
  <div class="sheetcard stack"><p>결제하면 바로 리포트를 만들기 시작해요. 그 뒤에는 청약철회가 제한될 수 있어요. 내용에 문제가 있으면 환불받을 수 있어요.</p><p>환불은 토스 앱의 구매내역에서 신청해요.</p><p>문의할 때는 리포트 번호를 함께 알려 주세요.<br>${mail}</p></div>
  ${when(!is("ticket"), `<div class="sheetcard price-row"><span>가격</span><span class="subtitle">${is("price-loading") ? "불러오는 중" : is("price-failed") ? "확인하지 못함" : PRICE}</span></div>`)}
  ${when(notice, notice && `<div class="banner" role="status" style="margin-top:12px;background:var(--color-status-bg)"><p>${notice[0]}</p>${when(notice[1], `<button class="btn soft" style="background:#fff">${notice[1]}</button>`)}</div>`)}
  </main><div class="dock"><button class="btn fill" ${when(blocked, "disabled")}>${is("ticket") ? "리포트 만들기" : is("ready", "not-paid") ? `${PRICE} 결제하기` : "결제하기"}</button></div>`;
}

fetch("../../web/toss/sample_days.json").then((response) => response.json()).then((people) => {
  document.body.innerHTML = { home, birth, confirm }[screen](people);
  const sample = document.getElementById("sample");
  document.querySelectorAll(".people button").forEach((button) => button.addEventListener("click", () => {
    sample.classList.remove("draw");
    document.querySelectorAll(".people button").forEach((other) => other.setAttribute("aria-pressed", other === button));
    const levels = people[button.dataset.i].days;
    sample.querySelectorAll("circle").forEach((dot, i) => dot.setAttribute("fill", FILL[levels[i]]));
  }));
});
