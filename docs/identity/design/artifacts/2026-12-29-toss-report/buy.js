// 첫 화면, 입력, 구매 전 확인 시안. 주소의 screen과 state로 고른다.
// 견본 1판(1997년 4월생)의 달의 흐름. 시작하는 달과 a 좋음, c 보통, d 조심
const FLOW = [[2, "a"], [3, "a"], [4, "d"], [5, "c"], [6, "c"], [7, "d"], [8, "c"], [9, "c"], [10, "c"], [11, "a"], [12, "a"], [1, "c"]];
const octoberOf = (days) => { const from = (Date.UTC(2027, 9, 1) - Date.UTC(2027, 1, 4)) / 864e5; return days.slice(from, from + 31); };


function home(people) {
  const [me, mother] = people;
  return `${nav}<main>
  ${when(is("resume"), `<div class="banner" role="status"><h2 class="subtitle">돈은 이미 냈고, 아직 만들지 않은 리포트가 있어요</h2><p style="margin-top:6px">다시 결제하지 않고 이어서 만들 수 있어요.</p></div>`)}
  <header class="cover"><h1 class="hero">태어난 날로 읽는<br>나의 2027년</h1>
    <div id="sample" class="draw">${wheel(me.days)}</div>
    <p class="note" style="text-align:center;margin-top:12px">점 하나가 하루예요. 밝은 금빛일수록 잘 풀리고, 어두운 점은 조심할 날이에요.</p>
    <div class="people" role="group" aria-label="다른 사람의 예시">${people.slice(0, 3).map((p, i) => `<button data-days="${p.days}" aria-pressed="${!i}">${+p.born.slice(0, 4)}년 ${+p.born.slice(5, 7)}월생</button>`).join("")}</div>
  </header>
  <section style="margin-top:28px"><p class="read">태어난 날과 시간을 넣으면 2027년 2월 4일 입춘부터 1년을 한 편으로 읽어요.</p></section>
  ${when(is("has-reports"), `<section><div style="display:flex;justify-content:space-between;align-items:center"><h2 class="title">내 리포트</h2><button class="text-btn">모두 보기</button></div><div style="margin-top:8px">${row({ name: "지민", date: "12월 29일", days: me.days })}${row({ name: "엄마", date: "12월 29일", days: mother.days })}</div></section>`)}
  ${when(is("load-failed"), `<div class="banner" role="status"><p>내 리포트를 불러오지 못했어요. 산 리포트는 그대로 있어요.</p><button class="btn soft">다시 불러오기</button></div>`)}
  <section><h2 class="title">리포트에 담긴 것</h2><p class="note" style="margin-top:6px">1997년 4월에 태어난 가상 인물의 리포트에서 가져왔어요.</p><ul class="inside">
    <li><h3 class="subtitle">2027년 한 해</h3><p class="read-s">하고 싶은 일도 돈 들어갈 일도 함께 늘어나는 해예요.</p></li>
    <li><h3 class="subtitle">열두 달</h3><p class="read-s">밤이 가장 길고, 여름에 쓴 힘이 다시 차는 때예요.</p><div class="months" aria-hidden="true">${FLOW.map(([month, flow]) => `<span class="fl-${flow}">${month}</span>`).join("")}</div></li>
    <li><h3 class="subtitle">366일 달력</h3><p class="read-s">아주 잘 풀리는 날 42일, 조심할 날 73일</p><p class="label mini-head">2027년 10월</p><div class="mini" aria-hidden="true">${"<span></span>".repeat(5)}${[...octoberOf(me.days)].map((l, i) => `<span class="lv-${l}">${i + 1}</span>`).join("")}</div><ul class="mini-legend note"><li><i class="lv-a"></i>아주 잘 풀리는 날</li><li><i class="lv-b"></i>잘 풀리는 날</li><li><i class="lv-d"></i>조심할 날</li></ul></li>
    <li><h3 class="subtitle">특별한 날</h3><p class="read-s">2027년에 가장 좋은 날은 10월 24일 일요일이에요.</p></li>
    <li><h3 class="subtitle">같은 2027년을 만나는 사람</h3><p class="read-s">약 800명 중 1명</p></li></ul></section>
  <section><p class="read">가족이나 친구의 사주로도 볼 수 있어요. 이름을 넣으면 그 이름으로 불러요.</p></section>
  <section><h2 class="subtitle">사기 전에 알아 둘 것</h2><ul class="bullets" style="margin-top:12px">
    <li>2029년 2월 4일까지 보관하고 그 뒤에는 지워요. 파일로 내려받으면 계속 볼 수 있어요.</li><li>태어난 시간을 몰라도 볼 수 있어요.</li><li>사면 바로 만들기 시작해서 그 뒤에는 환불이 어려울 수 있어요. 내용에 문제가 있으면 환불받을 수 있어요.</li><li>사주로 읽는 한 해 풀이예요. 큰 결정에는 다른 정보도 함께 살펴보면 좋아요.</li><li>궁금한 점은 메일로 물어봐 주세요.<br>${mail}</li></ul>
    <div class="legal" style="margin-top:8px"><a href="#">이용약관</a><a href="#">개인정보 처리방침</a></div></section>
  </main><div class="dock">${is("resume") ? `<button class="btn fill">이어서 만들기</button>` : `<p class="price">한 편에 ${PRICE}</p><button class="btn fill">새로 보기</button>`}</div>`;
}

const error = (condition, id, text) => when(condition, `<p class="error" id="${id}">${text}</p>`);
function birth() {
  const bad = is("invalid"), young = is("too-young"), filled = is("filled", "checking", "check-failed", "abroad", "lunar"), unknown = is("time-unknown");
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
  <p class="note" style="margin-top:28px">넣은 정보는 리포트를 만들고 다시 보는 데 써요. 리포트를 지우면 함께 지워요.</p><p class="note under">다른 사람의 정보를 넣을 때는 그 사람에게 먼저 알려 주세요.</p></form></main>
  <div class="dock">${when(is("check-failed"), `<p class="error above" role="status">넣은 정보를 확인하지 못했어요. 다시 눌러 주세요.</p>`)}<button class="btn fill ${when(is("checking"), "breathe")}" ${when(is("checking"), 'aria-busy="true"')}>다음</button></div>`;
}

function confirm() {
  // 결제할 수 없거나 결제되지 않은 이유. 누른 버튼과 같은 띠에 두어 바로 보이게 한다
  const notice = {
    "price-failed": "가격을 불러오지 못해 아직 결제할 수 없어요. 다시 불러와 주세요.",
    "update-app": "지금 토스 앱에서는 결제할 수 없어요. 토스 앱을 업데이트하면 구매할 수 있어요.",
    unsupported: "이 기기나 계정에서는 구매할 수 없어요. App Store나 Google Play 계정의 국가가 한국으로 되어 있는지 확인해 주세요.",
    "not-paid": "결제되지 않았어요. 돈은 나가지 않았으니 다시 결제할 수 있어요.",
    offline: "인터넷에 연결되어 있지 않아요. 연결되면 이어서 결제할 수 있어요.",
  }[state];
  const canPay = is("ready", "", "not-paid", "offline", "paying");
  const label = { ticket: "결제 없이 만들기", "price-failed": "가격 다시 불러오기", "update-app": "토스 앱 업데이트하기" }[state] ?? (canPay ? `${PRICE} 결제하기` : "결제하기");
  return `${nav}<main><h1 class="display" style="padding:32px 20px 20px">엄마의 리포트가 맞나요?</h1>
  <div class="sheetcard"><div class="top"><p class="subtitle">엄마</p><button class="text-btn">고치기</button></div><p>양력 1964년 10월 3일, 오전 6시 20분</p><p>여성</p><p>한국에서 태어난 것으로 계산해요</p></div>
  <div class="sheetcard"><p>2027년 2월 4일부터 1년의 풀이예요. 일, 돈, 관계, 몸과 마음과 열두 달, 날마다의 달력, 특별한 날이 담겨요.</p></div>
  <div class="sheetcard"><h2 class="subtitle">2029년 2월 4일까지 보관해요</h2><p style="margin-top:6px">그 뒤에는 지워요. 파일로 내려받으면 계속 볼 수 있어요.</p></div>
  <div class="sheetcard stack"><p>결제하면 바로 리포트를 만들기 시작해요. 그 뒤에는 청약철회가 제한될 수 있어요. 내용에 문제가 있으면 환불받을 수 있어요.</p><p>환불은 토스 앱의 구매내역에서 신청해요.</p><p>미성년자가 부모님 같은 법정대리인의 동의 없이 구매하면, 본인이나 법정대리인이 계약을 취소할 수 있어요.</p><p>문의할 때는 리포트 번호를 함께 알려 주세요.<br>${mail}</p></div>
  ${when(!is("ticket"), `<div class="sheetcard price-row"><span>가격</span><span class="subtitle">${is("price-loading") ? "불러오는 중" : is("price-failed") ? "확인하지 못함" : PRICE}</span></div>`)}
  ${when(is("ticket"), `<div class="banner" style="margin-top:12px;background:var(--color-status-bg)"><p>이미 결제한 리포트예요. 돈을 다시 내지 않고 만들 수 있어요.</p></div>`)}
  </main><div class="dock yield">${when(notice, `<p class="error above" role="status">${notice}</p>`)}${when(canPay, `<p class="note above">결제한 뒤에는 청약철회가 제한될 수 있어요.</p>`)}<button class="btn fill" ${when(is("price-loading", "unsupported"), "disabled")}>${label}</button></div>`;
}

draw({ home, birth, confirm }).then(() => {
  const sample = document.getElementById("sample");
  document.querySelectorAll(".people button").forEach((button) => button.addEventListener("click", () => {
    sample.classList.remove("draw");
    document.querySelectorAll(".people button").forEach((other) => other.setAttribute("aria-pressed", other === button));
    sample.querySelectorAll("circle").forEach((dot, i) => dot.setAttribute("fill", FILL[button.dataset.days[i]]));
  }));
});
