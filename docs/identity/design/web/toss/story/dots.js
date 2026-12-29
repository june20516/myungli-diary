// A안: 점 366개가 장면마다 자리를 바꾼다. canvas 하나, 라이브러리 없음. 움직임이 끝나면 그리기를 멈춘다.
const canvas = document.querySelector("canvas"), ctx = canvas.getContext("2d");
const COLOR = { very_good: [255, 210, 122, 1], good: [217, 183, 122, 1], neutral: [255, 255, 255, .2], caution: [20, 32, 23, .6] };
const FAINT = [255, 255, 255, .14], DARK = [51, 37, 10], NAVY = [34, 66, 84], TURN = 2 * Math.PI, MOVE = 850;
const color = levels.map((level) => COLOR[level]);
let W, H, dots = null, after = () => {}, began = 0, frame = 0, wide = 0;

const polar = (cx, cy, r, turn) => ({ x: cx + r * Math.cos(turn * TURN - TURN / 4), y: cy + r * Math.sin(turn * TURN - TURN / 4) });
const seed = (i) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
const wheel = ({ cx, cy, size }) => color.map((c, i) => {
  const r = size * (.155 + (i / 60) * .052);
  return { ...polar(cx, cy, r, (i % 60) / 60), r: Math.min((TURN * r) / 60, size * .052) * .42, c };
});
/** 한 해를 한 바퀴로. 고른 날은 밝게 두고 나머지는 옅게 */
const ring = ({ cx, cy, size }, picked, faint = FAINT) => color.map((c, i) => ({ ...polar(cx, cy, size * .47, i / 366), r: picked.has(i) ? 4 : 1.6, c: picked.has(i) ? COLOR.very_good : faint }));
function label(words, x, y, size, rgb = [255, 255, 255], weight = 600) {
  return (alpha) => { ctx.font = `${weight} ${size}px Pretendard`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = `rgba(${rgb},${alpha})`; ctx.fillText(words, x, y); };
}
const all = (...draws) => (alpha) => draws.forEach((draw) => draw(alpha));

/** 장면마다 점이 갈 자리와, 다 간 뒤에 얹을 글자 */
const LAYOUT = {
  open: ({ top, height }) => [color.map((c, i) => ({ x: seed(i) * W, y: top + 8 + seed(i + 500) * Math.max(60, height - 28), r: 2 + seed(i + 900) * 3, c: levels[i] === "caution" ? [120, 138, 160, .5] : c }))],
  // 무늬를 화면보다 크게 두어 아래와 오른쪽으로 넘친다
  title: ({ left, top, width }) => [wheel({ cx: left + width * .66, cy: top + width * .67 + 40, size: width * 1.34 })],
  flow({ cx, cy, left, width, height }) {
    const step = width / 12, pitch = Math.min(step / 3.4, 9), lift = { good: -1, neutral: 0, caution: 1 }, rise = Math.min(height * .17, 70);
    const where = [], names = [];
    year.months.forEach((month, m) => {
      const first = indexOf(month.start), count = indexOf(month.end) - first + 1, x0 = left + step * (m + .5), y0 = cy + lift[month.flow] * rise;
      for (let k = 0; k < count; k++) where[first + k] = { x: x0 + ((k % 3) - 1) * pitch, y: y0 + (Math.floor(k / 3) - 5) * pitch, r: pitch * .4, c: { good: [201, 128, 22, 1], neutral: [203, 195, 176, 1], caution: [92, 92, 88, 1] }[month.flow] };
      names.push(label(`${utc(month.start).getUTCMonth() + 1}`, x0, cy + height * .5 - 10, 13, DARK));
    });
    return [color.map((_, i) => where[i] ?? where[i - 1]), all(...names)];
  },
  // 큰 수 아래에서 금빛 날들이 피어 화면 밖까지 번진다
  count({ left, top, width, height }) {
    const size = width * 1.16, cx = left + width * .42, cy = top + size * .5 + 20;
    const rank = { very_good: 0, good: 1, neutral: 2, caution: 3 };
    const order = levels.map((level, i) => i).sort((a, b) => rank[levels[a]] - rank[levels[b]] || a - b), place = [];
    order.forEach((day, n) => { const r = size * .49 * Math.sqrt((n + .5) / 366), t = n * 2.39996; place[day] = { x: cx + r * Math.cos(t), y: cy + r * Math.sin(t), r: size * .0185, c: levels[day] === "caution" ? [120, 150, 132, .5] : color[day] }; });
    return [place];
  },
  /** 갈래의 그림문자. 드는 날의 수만큼 금빛이고, 고른 날 셋까지는 아래에 날짜로 */
  label({ cx, top, left, width, height, size }, { label: mark }) {
    const below = mark.whole ? 0 : 84, half = Math.min(width, height - below - 72) / 2, y0 = top + (height - below) / 2;
    const chosen = mark.dates ?? mark.range ?? [], figure = FIGURE[mark.family](366), y1 = top + height - 40, draws = [];
    const place = figure.map(([x, y], i) => ({ x: cx + x * half, y: y0 + y * half, r: half * (i < mark.count ? .03 : .022), c: i < mark.count ? COLOR.very_good : [255, 255, 255, .4] }));
    chosen.forEach((date, n) => {
      const gap = Math.min(width / 3, 112), x = cx + (n - (chosen.length - 1) / 2) * gap;
      if (mark.dates) place[365 - n] = { x, y: y1, r: 32, c: COLOR.very_good };
      draws.push(label(`${utc(date).getUTCMonth() + 1}.${utc(date).getUTCDate()}`, x, y1, 17, mark.dates ? DARK : [255, 255, 255]));
    });
    if (mark.range) draws.push(label("~", cx, y1, 17));
    return [place, all(...draws)];
  },
  trip(box, { trip }) {
    const first = indexOf(trip.start), base = ring(box, new Map(), [...NAVY, .3]), { cx, cy, size } = box, [name, dx, dy] = DIRECTION[trip.direction];
    const draws = [0, 1, 2, 3].map((k) => {
      const far = size * (-.27 + k * .18), p = { x: cx + dx * far, y: cy + dy * far };
      base[first + k] = { ...p, r: size * (.05 + k * .013), c: [...NAVY, 1] };
      return label(`${utc(later(trip.start, k)).getUTCDate()}`, p.x, p.y, Math.round(size * .05));
    });
    draws.push(...[["북", 0, -1], ["남", 0, 1], ["동", 1, 0], ["서", -1, 0]].map(([side, x, y]) => label(side, cx + x * size * .41, cy + y * size * .41, 13, NAVY)));
    return [base, all(...draws)];
  },
  best({ cx, cy, size }, scene) {
    const day = indexOf(scene.date), date = utc(scene.date);
    // 하루가 화면을 채우고, 나머지 365일은 햇살이 된다
    const place = color.map((_, i) => ({ ...polar(cx, cy, size * (.27 + .021 * (i % 12) + (i % 24 < 12 ? .012 : 0)), Math.floor(i / 12) / 31), r: size * .0075, c: [...DARK, .5 - .03 * (i % 12)] }));
    place[day] = { x: cx, y: cy, r: Math.hypot(W, H), c: COLOR.very_good, first: true };
    return [place, all(label(`${date.getUTCMonth() + 1}월`, cx, cy - size * .13, Math.round(size * .07), DARK), label(`${date.getUTCDate()}`, cx, cy + size * .03, Math.round(size * .25), DARK))];
  },
  rarity({ cx, cy, left, width, height }) {
    const n = year.rarity.oneIn, unit = n <= 1500 ? 1 : n <= 15000 ? 10 : 100, total = Math.round(n / unit);
    const pitch = Math.min(Math.sqrt((width * (height - 40)) / total), 22), cols = Math.floor(width / pitch), rows = Math.ceil(total / cols);
    const at = (k) => ({ x: cx + ((k % cols) - (cols - 1) / 2) * pitch, y: cy - 14 + (Math.floor(k / cols) - (rows - 1) / 2) * pitch });
    const me = Math.floor(rows / 2) * cols + Math.floor(cols * .62), extra = Math.max(0, total - 366);
    const place = color.map((_, i) => ({ ...at(i % total), r: i === me ? pitch * .9 : pitch * .3, c: i === me ? COLOR.very_good : i < total ? [255, 255, 255, .3] : [255, 255, 255, 0] }));
    const rest = (alpha) => { for (let k = 366; k < 366 + extra; k++) { const p = at(k); ctx.beginPath(); ctx.arc(p.x, p.y, k === me ? pitch * .9 : pitch * .3, 0, TURN); ctx.fillStyle = k === me ? `rgba(255,210,122,${alpha})` : `rgba(255,255,255,${.3 * alpha})`; ctx.fill(); } };
    return [place, all(rest, label(unit === 1 ? "점 하나가 한 사람이에요" : `점 하나가 ${unit}명이에요`, cx, cy + height * .5 - 10, 13, [255, 255, 255], 400))];
  },
  end: (box) => [box.size > 130 ? wheel(box) : color.map(() => ({ x: box.cx, y: box.cy, r: 0, c: [255, 255, 255, 0] }))],
};

const ease = (t) => 1 - (1 - t) ** 3;
function draw(now) {
  const passed = STILL ? 1e9 : now - began;
  ctx.setTransform(wide, 0, 0, wide, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(0, -$(".scene").scrollTop); // 글자를 키워 장면이 길어지면 그림도 함께 밀린다
  let moving = false;
  for (const dot of order) {
    const t = Math.min(1, Math.max(0, (passed - dot.wait) / MOVE)), e = ease(t), { from, to } = dot;
    if (t < 1) moving = true;
    const [r, g, b, a] = from.c.map((v, k) => v + (to.c[k] - v) * e);
    dot.now = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, r: Math.max(0, from.r + (to.r - from.r) * e), c: [r, g, b, a] };
    ctx.beginPath(); ctx.arc(dot.now.x, dot.now.y, dot.now.r, 0, TURN); ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`; ctx.fill();
  }
  const alpha = Math.min(1, Math.max(0, (passed - MOVE - 250) / 300));
  if (alpha > 0) after(alpha);
  if (moving || alpha < 1) frame = requestAnimationFrame(draw);
}
let order = [];
function show(scene) {
  $(".scene").innerHTML = words(scene) + (scene.kind === "end" ? endWords() : "") + `<div class="stage"></div>`;
  W = innerWidth; H = innerHeight; wide = Math.min(devicePixelRatio, 2);
  canvas.width = W * wide; canvas.height = H * wide;
  const { left, top, width, height } = $(".stage").getBoundingClientRect(), size = Math.min(width, height - 12);
  const [place, letters = () => {}] = LAYOUT[scene.kind]({ cx: left + width / 2, cy: top + height / 2, left, top, width, height, size }, scene);
  $(".scene").scrollTop = 0;
  dots ??= place.map((p) => ({ now: { ...p, y: p.y - 40, r: 0, c: [...p.c.slice(0, 3), 0] } }));
  dots.forEach((dot, i) => { dot.from = dot.now; dot.to = place[i]; dot.wait = place[i].first ? 0 : (i / 366) * 350; });
  order = [...dots].sort((a, b) => (b.to.first ? 1 : 0) - (a.to.first ? 1 : 0));
  after = letters; began = performance.now();
  cancelAnimationFrame(frame); frame = requestAnimationFrame(draw);
}
addEventListener("scroll", () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); }, { passive: true, capture: true });
let lastWidth = innerWidth;
addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; go(at); } });
