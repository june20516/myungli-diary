// 도시 고르기, 이미 산 리포트, 결제 확인, 만드는 중, 목록, 지우기 시안. 주소의 screen과 state로 고른다.
const plainScreen = (title, body, buttons, more = "") => `${nav}<main class="page"><h1 class="display">${title}</h1>${when(body, `<p class="read">${body}</p>`)}${more}</main><div class="dock stack-s yield">${buttons}</div>`;
const HOME = `<button class="btn quiet">처음으로</button>`;
const CHECK = `<button class="btn fill">다시 확인하기</button>`;

function order() {
  const [title, body, money] = {
    checking: ["결제를 확인하고 있어요"],
    "not-granted": ["결제는 끝났어요. 리포트로 이어 갈게요", "지금 다시 확인하거나 다음에 열어도 이어져요. 다시 결제하지 않아도 돼요."],
    pending: ["결제 승인을 기다리고 있어요", "App Store나 Google Play의 승인을 기다려요. 가족의 승인이 필요하면 보호자가 승인해야 해요. 승인된 뒤 다시 열면 이어서 만들어요.", "돈이 나갔는지는 이 화면에서 알 수 없어요. 결제 수단의 내역에서 확인해 주세요."],
    store: ["스토어가 결제를 확인하지 못했어요", "돈이 나갔다면 App Store나 Google Play의 구매 내역에서 환불을 신청해 주세요."],
    unknown: ["결제가 끝났는지 아직 몰라요", "먼저 다시 확인해 주세요. 결제됐으면 바로 이어서 만들어요."],
  }[state];
  if (is("checking")) return `${nav}<main class="page"><h1 class="display breathe" role="status">${title}</h1></main><div class="dock">${HOME}</div>`;
  const help = `${when(money, `<p>${money}</p>`)}<p>계속 이 상태면 결제한 날짜와 시각을 메일로 알려 주세요.<br>${mail}</p>`;
  return plainScreen(title, body, when(!is("store"), CHECK) + HOME, help);
}

function making(people) {
  const done = is("done"), failed = is("failed", "retry-failed");
  const title = failed ? "리포트를 만들지 못했어요" : "엄마의 2027년을 만들고 있어요";
  const body = failed ? "이미 낸 돈으로 다시 만들 수 있어요. 더 내지 않아요." : is("slow") ? "평소보다 오래 걸려요. 산 리포트는 그대로 있어요." : "나가도 계속 만들어요. 내 리포트에서 볼 수 있어요.";
  return `${nav}<main class="cover full"><h1 class="display" role="status">${title}</h1>${when(!failed, `<div class="${when(!done, "breathe")}">${wheel(done ? people[1].days : PLAIN)}</div>`)}
    <p class="read">${body}</p>${when(failed, `<div class="on-cover"><p class="label">리포트 번호</p><p class="number">7K2M9QX4TB6A</p><p>계속 만들지 못하면 이 번호를 메일로 보내 주세요. 확인하고 만들어 드리거나 환불 방법을 알려 드려요.<br>${mail}</p></div>`)}${when(is("offline"), `<p class="on-cover">인터넷이 끊겼어요. 연결되면 이어서 확인해요.</p>`)}</main>
    <div class="dock on-dark stack-s yield ${when(is("retry-failed"), "tall")}">${when(is("retry-failed"), `<p class="on-cover" role="status">아직 만들지 못했어요. 잠시 뒤 다시 누르거나 위의 메일로 알려 주세요.</p>`)}${when(failed, `<button class="btn paper">다시 만들기</button>`)}<button class="btn line">내 리포트로 가기</button></div>`;
}

function same(people) {
  const ready = !is("making");
  return `${nav}<main class="page"><h1 class="display">같은 사주로 산 엄마의 리포트가 있어요</h1><p class="read">같은 사주로 다시 사도 내용이 거의 같아요.</p>${when(is("other-calendar"), `<p>넣은 음력 날짜는 이 리포트의 양력 생일과 같은 날이에요.</p>`)}
    ${row({ name: "엄마", date: "12월 29일", days: ready ? people[1].days : PLAIN, label: ready ? "읽기" : "만드는 중" })}</main>
    <div class="dock stack-s yield"><button class="btn fill">이미 산 리포트 보기</button><button class="btn soft">그래도 새로 사기</button></div>`;
}

function list([me, mother, brother]) {
  const buy = `<div class="dock"><button class="btn fill">새로 보기</button></div>`;
  const page = (content) => `${nav}<main class="page"><h1 class="display">내 리포트</h1>${content}</main>${buy}`;
  if (is("empty")) return page(`<p class="read">지금 볼 수 있는 리포트가 없어요.</p><p class="note">지운 리포트는 다시 볼 수 없어요. 구매한 기록은 토스 앱의 구매내역에 남아 있어요.</p>`);
  if (is("load-failed")) return page(`<div class="banner flat" role="status"><p>내 리포트를 불러오지 못했어요. 산 리포트는 그대로 있어요.</p><button class="btn soft">다시 불러오기</button></div>`);
  const rows = [
    { name: "아버지", date: "12월 30일", days: PLAIN, label: "만드는 중" },
    { name: "가나다라마바사아자차", date: "12월 30일", days: PLAIN, label: "다시 만들기", remove: true },
    { name: "지민", date: "12월 29일", days: me.days, remove: true },
    { name: "엄마", date: "12월 29일", days: mother.days, remove: true },
    { name: "동생", date: "12월 29일", days: brother.days, label: "환불됨", note: "환불해서 더는 열리지 않아요.", remove: true },
  ];
  return page(`<p class="note">2029년 2월 4일까지 보관해요. 그 뒤에도 보려면 파일로 내려받아 주세요.</p><div>${rows.map(row).join("")}</div>`) + when(is("deleted"), `<p class="toast" role="status">리포트를 지웠어요</p>`);
}

const remove = () => `<div class="scrim center"><div class="dialog" role="alertdialog" aria-labelledby="t"><h2 class="subtitle warn" id="t">엄마의 리포트를 지울까요?</h2>
  <p class="note">되돌릴 수 없어요. 넣은 사주 정보도 함께 지워요. 다시 보려면 새로 사야 해요.</p><p class="note">지우는 것은 환불 신청이 아니에요. 내용에 문제가 있으면 지우기 전에 환불을 신청해 주세요.</p>${when(is("failed"), `<p class="error" role="status">지우지 못했어요. 다시 해 주세요.</p>`)}
  <div class="two"><button class="btn soft" ${when(is("deleting"), "disabled")}>닫기</button><button class="btn ink ${when(is("deleting"), "breathe")}">지우기</button></div></div></div>`;

const CITIES = [["뉴욕", "미국 뉴욕주"], ["뉴올리언스", "미국 루이지애나주"], ["뉴델리", "인도"], ["뉴캐슬", "호주 뉴사우스웨일스주"]];
function city() {
  const found = CITIES.map(([name, region]) => `<li><button><span class="subtitle">${name}</span><span class="note">${region}</span></button></li>`).join("");
  const content = is("empty") ? `<p class="under">찾는 도시가 없어요. 가까운 큰 도시로 찾아 주세요.</p>`
    : is("error") ? `<p class="under">도시 목록을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.</p><button class="btn soft" style="margin-top:16px">다시 불러오기</button>` : `<ul class="cities">${found}</ul>`;
  return `<div class="scrim"><div class="sheet" role="dialog" aria-labelledby="t"><div class="sheet-top"><h2 class="title" id="t">태어난 곳</h2><button class="text-btn">닫기</button></div>
    <input class="input" aria-label="도시 이름" placeholder="도시 이름" ${when(!is(""), `value="${is("empty") ? "가나다" : "뉴"}"`)}>${content}</div></div>`;
}

draw({ city, same, order, making, list, delete: remove });
