// 내려받기 시트, 내려받는 파일, 공유 그림 시안.
// ?screen=save&state=|saving|failed, ?screen=file&who=me|mom(PDF의 쪽들), ?screen=image(고른 그림), ?screen=images(공유 그림 비교)
const levelsOf = ({ newYear }) => newYear.calendar.days.map(({ luckLevel }) => LEVEL[luckLevel]).join("");
const rarityWords = ({ oneIn, under }) => (under ? `${oneIn.toLocaleString("ko")}명 중 1명도 안 돼요` : `약 ${oneIn.toLocaleString("ko")}명 중 1명`);

const sharedWords = ({ oneIn, under }) => `2027년 운세가 거의 같은 사람은\n${under ? `${oneIn.toLocaleString("ko")}명 중 1명도 안 돼요` : `약 ${oneIn.toLocaleString("ko")}명 중 1명이에요`}`;

/** 파일에 담는 덩이. 덩이는 쪽 사이에서 나누지 않고, 묶음은 새 쪽에서 시작한다. */
function chapters({ newYear }) {
  const { natal, daeun, theme, topics: four, months: twelve, calendar: year, specialDays, rarity, wrap } = newYear;
  const head = (title) => `<h2 class="title">${title}</h2>`;
  const withHead = (title, blocks) => [head(title) + blocks[0], ...blocks.slice(1)];
  const holder = document.createElement("div");
  const pieces = (markup, selector) => { holder.innerHTML = markup; return [...holder.querySelectorAll(selector)].map((node) => node.outerHTML); };
  const grids = pieces(calendar(year), ".grid"), pairs = grids.map((grid, i) => (i % 2 ? null : `<div class="year">${grid}${grids[i + 1] ?? ""}</div>`)).filter(Boolean);
  const legend = pieces(calendar(year), ".read, .legend").join("");
  const period = daeun.period ? `<p class="label soft">${daeun.period.startYear}년 ~ ${daeun.period.endYear}년, ${readable(daeun.period.pillar)} 대운</p>` : "";
  const month = (item) => `<article class="topic"><p class="subtitle">${range(item)}</p><p class="note">${readable(item.pillar)}월, ${FLOW[item.flow]}</p>${read(item.text)}${meeting(item)}</article>`;
  const days = pieces(special(specialDays), ".special");
  return [
    withHead("타고난 사주", [pillars(natal), ...natal.paragraphs.map(read)]),
    withHead("지금 지나는 10년", [period + read(daeun.paragraphs[0]), ...daeun.paragraphs.slice(1).map(read)]),
    [`<h2 class="label soft">10년 만에 돌아온</h2><p class="hero">${text(theme.title)}</p>${read(theme.paragraphs[0])}`, ...theme.paragraphs.slice(1).map(read), ...theme.meetings.map((meeting) => read(meeting.text))],
    ...four.map((topic) => pieces(topics([topic]), ".topic > *").reduce((all, piece, i) => (i === 1 ? [all[0] + piece] : [...all, piece]), [])),
    withHead("열두 달의 흐름", twelve.map(month)),
    withHead("하루하루 달력", [legend, ...pairs]),
    days.length ? withHead("특별한 날", days) : null,
    [rarity ? `${head("같은 2027년을 만나는 사람")}<p class="display">${rarityWords(rarity)}</p><p class="note">${text(rarity.text)}</p>` : "", read(wrap)].filter(Boolean),
  ].filter(Boolean);
}

function file(data) {
  document.body.innerHTML = `<main class="paper-list"></main>`;
  const pages = document.querySelector("main");
  const newPage = (markup = "", cover = "") => {
    pages.insertAdjacentHTML("beforeend", `<div class="file-page ${cover}"><div class="file-page-body">${markup}</div><p class="foot"></p></div>`);
    return pages.lastElementChild.firstElementChild;
  };
  newPage(`<h1 class="hero">${data.name}의 2027년</h1>${wheel(levelsOf(data))}<p class="read lead">${text(data.newYear.headline)}</p><p class="note">2027년 2월 4일부터 2028년 2월 4일까지의 풀이예요.</p>`, "cover");
  for (const blocks of chapters(data)) {
    let body = newPage();
    for (const block of blocks) {
      const wrapper = document.createElement("div");
      wrapper.innerHTML = block;
      body.append(wrapper);
      if (body.scrollHeight > body.clientHeight && body.children.length > 1) { wrapper.remove(); body = newPage(); body.append(wrapper); }
      if (body.scrollHeight > body.clientHeight) console.log("쪽 넘침:", wrapper.textContent.slice(0, 30));
    }
  }
  document.querySelectorAll(".foot").forEach((foot, i, all) => (foot.textContent = `2027 정미년 신년 리포트 ${i + 1}/${all.length}`));
  console.log("쪽 수", document.querySelectorAll(".file-page").length);
}

const picture = (data, kind) => {
  const title = `<p class="hero">${text(data.newYear.theme.title)}</p>`, count = `<p class="subtitle">${sharedWords(data.newYear.rarity)}</p>`, source = `<p class="note">2027 신년 리포트</p>`;
  return `<div class="picture ${kind}">${kind === "words" ? title + count + wheel(levelsOf(data)) + source : wheel(levelsOf(data)) + title + count + source}</div>`;
};

// 고르지 않은 밝은 바탕 안의 색. 비교 화면에서만 쓰므로 toss.css에 두지 않는다
const COMPARE_STYLE = `<style>
  .pictures{display:flex;gap:16px}
  .light{background:#f7f7f5;color:#2b2b2a;--toss-pattern-great:#c98a1e;--toss-pattern-good:#e6c27e;--toss-pattern-plain:#dcddd9;--toss-pattern-caution:#7d7f7b}
  .light .note{color:#5c5d5a}
</style>`;

function save(data) {
  const saving = is("saving");
  return `<div class="scrim"><div class="sheet" role="dialog" aria-labelledby="t"><div class="sheet-top"><h2 class="title" id="t">내려받기와 공유</h2><button class="text-btn">닫기</button></div>
    <section class="give"><div class="give-top"><span class="leaf stack">${wheel(levelsOf(data))}</span><div><h3 class="subtitle">리포트 전체 파일</h3><p>파일에 이름은 들어가고 태어난 날은 들어가지 않습니다. 보관 기한이 지나도 볼 수 있습니다.</p></div></div>
      ${when(is("failed"), `<p class="error" role="status">저장하지 못했어요. 기기에 남은 공간이 있는지, 사진과 파일 접근을 허용했는지 확인해 주세요.</p>`)}<button class="btn fill ${when(saving, "breathe")}" ${when(saving, 'aria-busy="true"')}>${saving ? "저장하고 있어요" : "파일로 내려받기"}</button></section>
    <section class="give"><div class="give-top"><span class="leaf">${wheel(levelsOf(data))}</span><div><h3 class="subtitle">공유할 그림</h3><p>2027년을 한 줄로 적은 그림입니다. 이름과 태어난 날은 들어가지 않습니다.</p></div></div><div class="two"><button class="btn soft">그림 저장하기</button><button class="btn soft">글과 링크 공유하기</button></div></section></div></div>`;
}

fetch(`report-${query.get("who") ?? "me"}.json`).then((response) => response.json()).then(async (data) => {
  await document.fonts.load('17px "Gowun Dodum"');
  if (query.has("n")) data.newYear.rarity.oneIn = Number(query.get("n")); // 공유 그림에서 수의 자리를 바꿔 본다
  if (screen === "file") return file(data);
  document.body.innerHTML = { save: () => save(data), image: () => picture(data, "wheel-first"), images: () => `${COMPARE_STYLE}<div class="pictures">${picture(data, "wheel-first")}${picture(data, "words")}${picture(data, "wheel-first light")}</div>` }[screen]();
});
