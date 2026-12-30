// 한 해 무늬: 366일의 등급(a, b, c, d)을 SVG로 그린다. 첫 칸이 2월 4일이다.
const FILL = { a: "var(--toss-pattern-great)", b: "var(--toss-pattern-good)", c: "var(--toss-pattern-plain)", d: "var(--toss-pattern-caution)" };
const svg = (size, body, cls) => `<svg class="${cls}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${body}</svg>`;

/** A. 60일이 한 바퀴. 같은 간지의 날이 같은 방향에 놓여 사람마다 다른 살이 생긴다. */
function wheel(days, { size = 320, inner = 50, pitch = 16.6 } = {}) {
  const c = size / 2;
  const dots = [...days].map((level, i) => {
    const angle = ((i % 60) / 60) * 2 * Math.PI - Math.PI / 2;
    const r = inner + (i / 60) * pitch;
    const dot = Math.min((2 * Math.PI * r) / 60, pitch) * 0.42;
    return `<circle style="--i:${i}" cx="${(c + r * Math.cos(angle)).toFixed(2)}" cy="${(c + r * Math.sin(angle)).toFixed(2)}" r="${dot.toFixed(2)}" fill="${FILL[level]}"/>`;
  });
  return svg(size, dots.join(""), "wheel");
}

/** B. 달마다 한 줄, 서른한 칸. */
function quilt(days, { size = 320 } = {}) {
  const cell = size / 31;
  let day = new Date(Date.UTC(2027, 1, 4));
  const rects = [...days].map((level, i) => {
    const row = (day.getUTCFullYear() - 2027) * 12 + day.getUTCMonth() - 1;
    const x = (day.getUTCDate() - 1) * cell;
    day = new Date(day.getTime() + 864e5);
    return `<rect style="--i:${i}" x="${(x + 0.8).toFixed(2)}" y="${row * 19 + 34}" width="${(cell - 1.6).toFixed(2)}" height="16" rx="2.5" fill="${FILL[level]}"/>`;
  });
  return svg(size, rects.join(""), "quilt");
}
