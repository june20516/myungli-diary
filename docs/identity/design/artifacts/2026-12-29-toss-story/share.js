// 공유 그림 둘을 견준다. now는 지금 것(무늬), tagged는 이름표. 이름과 생년월일, 날짜는 넣지 않는다.
const COLORS = { very_good: "#ffd27a", good: "#d9b77a", neutral: "rgba(255,255,255,.2)", caution: "rgba(20,32,23,.6)" };
const wheel = `<svg class="wheel" viewBox="0 0 320 320">${levels.map((level, i) => { const r = 50 + (i / 60) * 16.6, t = ((i % 60) / 60) * 2 * Math.PI - Math.PI / 2; return `<circle cx="${160 + r * Math.cos(t)}" cy="${160 + r * Math.sin(t)}" r="${Math.min((2 * Math.PI * r) / 60, 16.6) * .42}" fill="${COLORS[level]}"/>`; }).join("")}</svg>`;
const title = `<p class="hero">${text(year.theme.title)}</p>`, source = `<p class="source">2027 신년 리포트</p>`;
const now = `<article class="card now">${wheel}${title}${year.rarity ? `<p class="count">2027년 운세가 거의 같은 사람은<br>${people(year.rarity.oneIn)}이에요</p>` : ""}${source}</article>`;
const tagged = `<article class="card tagged ${LABELS.length < 3 ? "few" : ""}">${wheel}${title}<ul>${LABELS.map((label) => `<li style="--ground:${GROUND[label.family]}">${icon(label, 48, 80)}<span><b>${label.name}</b><small>${HOWMANY(label)}, ${label.oneIn}명 중 1명</small></span></li>`).join("")}</ul>${source}</article>`;
document.body.innerHTML = now + (LABELS.length ? tagged : "");
