// pattern.js의 wheel을 선으로 바꾼다. 큰 자리는 하루에 선 하나, 작은 자리(목록, 시트)는 첫 서른 날.
const HEIGHT = { a: [2, 26], b: [14, 14], c: [26, 2], d: [28, 14] };
const bar = (level, x, width, k) => `<rect class="${level}" x="${x}" y="${HEIGHT[level][0]}" width="${width}" height="${HEIGHT[level][1]}" style="--i:${k}"/>`;
function yearLines(days) {
  const rows = [0, 1, 2].map((row) => [...days].slice(row * 122, (row + 1) * 122).map((level, i) => `<g transform="translate(0 ${row * 46})">${bar(level, i * 3, 1.9, row * 122 + i)}</g>`).join(""));
  return `<svg class="lines" viewBox="0 0 366 134" preserveAspectRatio="none" height="252" aria-hidden="true">${rows.join("")}</svg>`;
}
/** 작은 자리: 첫 서른 날. 달마다 더하면 누구나 비슷해져서 날을 그대로 쓴다 */
const firstLines = (days) => `<svg class="lines first30" viewBox="0 0 90 44" preserveAspectRatio="none" aria-hidden="true">${[...days.slice(0, 30)].map((level, i) => bar(level, i * 3, 2, i)).join("")}</svg>`;
wheel = (days) => yearLines(days) + firstLines(days); // 어느 쪽을 보일지는 look.css가 자리로 고른다
// 견본 응답은 앞 시안의 폴더에 있다
const plainFetch = window.fetch;
window.fetch = (path) => plainFetch(path.startsWith("report-") ? `../2026-12-29-toss-report/${path}` : path);
