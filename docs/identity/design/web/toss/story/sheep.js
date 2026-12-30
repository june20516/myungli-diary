// 그림책 양. 네 자세는 그림 위에 눈꺼풀, 입, 꼬리를 SVG로 덧그려 움직인다. 좌표는 폭 640의 그림이고 둘레에 26을 더했다.
// 나머지 자세(friends, jump, star, trip, wow)는 숨만 쉰다.
const LINE = "#50201f", FACE = "#fce0c9", WOOL = "#f45f51", EDGE = 26;
const lid = (x, y) => `<g class="lid"><ellipse cx="${x}" cy="${y}" rx="37" ry="27" fill="${FACE}"/><path d="M${x - 24} ${y}q24 19 48 0" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/></g>`;
// 그림의 입을 코 아래(289)부터 가리고 새 입을 그린다. 원 둘은 볼 선의 양 끝이다
const mouth = `<g fill="${FACE}"><rect x="186" y="289" width="84" height="32" rx="6"/><circle cx="262" cy="285" r="9"/><circle cx="265" cy="321" r="8"/></g><path class="chew" d="M196 296q12 17 26 1q14 17 30 0" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>`;
const tail = (folder) => `<circle cx="196" cy="426" r="65" fill="${WOOL}"/><g class="tail"><image href="${folder}tail.webp" x="124" y="354" width="144" height="144" clip-path="circle(65px at 72px 72px)"/></g>`;
const POSES = {
  front: { height: 729, over: () => lid(226, 289) + lid(408, 289) },
  chew: { height: 621, over: () => lid(166, 246) + lid(304, 246) + mouth },
  back: { height: 720, over: tail },
  nap: { height: 445, over: () => "" },
};
/** folder는 그림이 있는 주소("…/img/"). 멈춘 그림에서는 덧그림을 빼고 파일만 쓴다 */
export function sheepSvg(pose, folder, moving) {
  if (!POSES[pose]) return `<img class="sheep body" src="${folder}sheep-${pose}.webp" alt="">`;
  const { height, over } = POSES[pose];
  return `<svg class="sheep" viewBox="${-EDGE} ${-EDGE} ${640 + 2 * EDGE} ${height + 2 * EDGE}" aria-hidden="true"><g class="body"><image href="${folder}sheep-${pose}.webp" x="${-EDGE}" y="${-EDGE}" width="${640 + 2 * EDGE}" height="${height + 2 * EDGE}"/>${moving ? over(folder) : ""}</g></svg>`;
}
