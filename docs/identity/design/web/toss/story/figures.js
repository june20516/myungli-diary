// 이름표 갈래 열하나의 그림문자와 장면의 바탕색(AQ9, #1907). 화면과 그림, 파일이 함께 쓴다.
/**
 * 갈래마다의 그림문자. 점 n개의 자리를 -1~1 네모 안에 준다. 앞쪽 점부터 금빛이 되므로 눈에 띄는 곳을 앞에 둔다.
 * 첫머리의 큰 그림, 이름표의 작은 그림, 본문의 그림이 모두 이것이다.
 */
const GOLD_TURN = 2.39996, circle = (x, y, r, t) => [x + r * Math.cos(t), y + r * Math.sin(t)];
const disc = (x, y, r, k, n) => circle(x, y, r * Math.sqrt((k + .5) / n), k * GOLD_TURN);
/** 모양 안을 고른 간격으로 채운다. part는 자리의 조각 번호(작을수록 먼저 금빛), 밖이면 -1 */
function packed(n, part) {
  for (let pitch = .3; ; pitch *= .985) {
    const spots = [];
    for (let row = 0, y = -1; y <= 1; y += pitch * .87, row++) for (let x = -1 + (row % 2) * pitch / 2; x <= 1; x += pitch) if (part([x, y]) >= 0) spots.push([x, y]);
    if (spots.length >= n) return spots.sort((a, b) => part(a) - part(b)).slice(0, n);
  }
}
const FIGURE = {
  // 떠나는 돛배: 돛부터 금빛이 된다
  move: (n) => packed(n, ([x, y]) => (x > .05 && x < .8 && y > -.95 + 1.7 * (x - .05) && y < .32 ? 0 : x < -.05 && x > -.62 && y > -.72 - 1.8 * (x + .05) && y < .32 ? 1 : y > .42 && y < .7 && Math.abs(x) < .9 - (y - .42) * 1.1 ? 2 : Math.abs(y - .86 - .05 * Math.sin(x * 11)) < .045 && Math.abs(x) < .97 ? 3 : -1)),
  // 눈: 눈꺼풀 선과 가운데 눈동자. 점이 적으면 눈꺼풀은 한 줄이라 작은 그림에서도 끊기지 않는다
  eyes: (n) => {
    const iris = Math.round(n * .36), rows = Math.max(1, Math.round(n / 120)), perLid = Math.ceil((n - iris) / rows / 2);
    return Array.from({ length: n }, (_, k) => {
      if (k < iris) return disc(0, 0, .33, k, iris);
      const m = k - iris, row = m % rows, along = Math.floor(m / rows), lid = along < perLid ? -1 : 1;
      const x = -1 + (2 * ((along % perLid) + .5)) / perLid;
      return [x * (.98 - row * .05), lid * (1 - x * x) * (.68 - row * .075)];
    });
  },
  // 소용돌이: 안으로 감긴다
  deep: (n) => Array.from({ length: n }, (_, k) => { const t = Math.sqrt(k / n); return circle(0, 0, .04 + .92 * t, -t * 19); }),
  // 이어진 날: 한 해를 줄 세우고 이어진 날만 밝힌다
  span: (n) => { const cols = Math.round(Math.sqrt(n * 1.25)), rows = Math.ceil(n / cols), first = Math.floor(rows / 2) * cols + Math.round(cols * .2); return Array.from({ length: n }, (_, k) => { const m = (first + k) % n; return [-.95 + 1.9 * ((m % cols) + .5) / cols, (Math.floor(m / cols) + .5 - rows / 2) * 1.9 / cols]; }); },
  // 씌워 주는 손: 겹겹의 지붕 아래 한 사람
  helper: (n) => Array.from({ length: n }, (_, k) => { const me = Math.round(n * .12); if (k < me) return disc(0, .55, .2, k, me); const m = k - me, band = m % 5, t = Math.floor(m / 5) / Math.floor((n - me) / 5); return circle(0, .5, .5 + band * .13, Math.PI * (1 + t)); }),
  // 돋는 해
  fresh: (n) => Array.from({ length: n }, (_, k) => { const sun = Math.round(n * .3); if (k < sun) { const [x, y] = disc(0, .3, .4, k, sun); return [x, y > .3 ? .6 - y : y]; } const m = k - sun, line = Math.round((n - sun) * .4); if (m < line) return [-.95 + 1.9 * ((m % (line / 3)) / (line / 3)), .42 + Math.floor(m / (line / 3)) * .13]; const ray = (m - line) % 11, far = Math.floor((m - line) / 11); return circle(0, .3, .56 + far * .42 / ((n - sun - line) / 11), Math.PI * (1 + (ray + .5) / 11)); }),
  // 엽전: 둥근 테에 네모난 구멍
  money: (n) => { const spots = []; for (let k = 0; spots.length < n; k++) { const [x, y] = disc(0, 0, .95, k, n * 1.115); if (Math.max(Math.abs(x), Math.abs(y)) > .27) spots.push([x, y]); } return spots; },
  // 오르는 계단
  work: (n) => { const steps = 6, unit = n / 21; return Array.from({ length: n }, (_, k) => { let m = n - 1 - k, s = 0; while (s < steps - 1 && m >= unit * (s + 1)) m -= unit * (s++ + 1); const wide = Math.max(3, Math.round(Math.sqrt(unit * 1.2))), row = Math.floor(m / wide), rows = Math.ceil(unit * (s + 1) / wide); return [-.95 + (s + ((m % wide) + .5) / wide * .86) * 1.9 / steps, .85 - (row + .5) / rows * (s + 1) * 1.65 / steps]; }); },
  // 펼친 책
  learn: (n) => Array.from({ length: n }, (_, k) => { const side = k % 2 ? 1 : -1, m = Math.floor(k / 2), cols = Math.round(Math.sqrt(n / 2 * .95)), x = ((m % cols) + .5) / cols, row = Math.floor(m / cols) / Math.ceil(n / 2 / cols); return [side * (.06 + .88 * x), -.6 + row * 1.2 - Math.sin(x * Math.PI * .9) * .2]; }),
  // 터져 나오는 말
  make: (n) => Array.from({ length: n }, (_, k) => { const rays = 18, ray = k % rays, t = (Math.floor(k / rays) + 1) / Math.ceil(n / rays); return circle(0, 0, (.16 + .8 * (1 - t) * (ray % 2 ? 1 : .72)), ray / rays * 2 * Math.PI); }),
  // 세 조각이 맞물림
  people: (n) => Array.from({ length: n }, (_, k) => { const who = k % 3, m = Math.floor(k / 3), [x, y] = circle(0, .06, .42, who * 2 * Math.PI / 3 - Math.PI / 2); return disc(x, y, .44, m, n / 3); }),
};
/** 갈래의 바탕색. 흰 글자와 4.5:1, 금빛 점과 3:1을 넘는다 */
const GROUND = { move: "#2b5468", eyes: "#7c3a4b", deep: "#2d3557", span: "#4a5560", helper: "#56467a", fresh: "#8a4a2e", money: "#5c4b1f", work: "#473c36", learn: "#1f5a56", make: "#8c3b30", people: "#3f5727" };
/** 장면의 바탕색. light는 어두운 글자를 쓰는 밝은 면 */
const SCENE = { open: ["#1d2733"], title: ["#48644c"], flow: ["#f3ecdc", "light"], count: ["#213a2c"], trip: ["#cfe0e6", "light"], best: ["#ffd27a", "light"], rarity: ["#1d2733"], end: ["#48644c"] };
