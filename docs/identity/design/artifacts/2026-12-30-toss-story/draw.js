// 스티커 목록을 HTML로 그린다. 첫머리와 다른 화면의 시안이 함께 쓴다.
import { sheepSvg } from "../../web/toss/story/sheep.js";
export const ROOT = "/docs/identity/design/web/toss/story/";
const FOLDER = `${ROOT}img/`;
const PROPS = await fetch(`${ROOT}props.json`).then((r) => r.json());
export { PROPS };
/** 모르는 이름표는 갈래의 소품을 쓴다 */
export const propOf = ({ kind, family }) => PROPS.kinds[kind] ?? PROPS.families[family];

const ON = { hot: "#16151c", sun: "#16151c", blue: "#fff" };
const round = (bumps, r, depth) => { const at = (i, k) => { const a = (i / bumps) * 2 * Math.PI; return `${(60 + Math.cos(a) * k).toFixed(1)} ${(60 + Math.sin(a) * k).toFixed(1)}`; }; return `M${at(0, r)}${Array.from({ length: bumps }, (_, i) => `Q${at(i + 0.5, r + depth * 2)} ${at(i + 1, r)}`).join("")}Z`; };
const badge = (inner, fill) => `<svg viewBox="0 0 120 120"><path d="${round(14, 47, 6)}" fill="${fill}" stroke="#fff" stroke-width="6"/>${inner}</svg>`;
const middle = (words, size, fill, extra = "") => `<text x="60" y="${60 + size * 0.36}" text-anchor="middle" font-weight="600" font-size="${size}" fill="${fill}" ${extra}>${words}</text>`;
// 흰 양의 얼굴. 붉은 양과 같은 갈색 선이다
const CROWD = `<svg viewBox="0 0 120 120"><g stroke="#fff" stroke-width="14" stroke-linejoin="round" fill="#fff"><path d="${round(9, 38, 7)}"/><ellipse cx="22" cy="66" rx="12" ry="7"/><ellipse cx="98" cy="66" rx="12" ry="7"/></g><g stroke="#50201f" stroke-width="4"><ellipse cx="22" cy="66" rx="12" ry="7" fill="#fce0c9"/><ellipse cx="98" cy="66" rx="12" ry="7" fill="#fce0c9"/><path d="${round(9, 38, 7)}" fill="#fffaf2"/><ellipse cx="60" cy="68" rx="25" ry="20" fill="#fce0c9"/><path d="M49 65v5M71 65v5M56 75q4 4 8 0" fill="none" stroke-linecap="round"/></g></svg>`;
const body = (one, moving) => {
  if (one.sheep) return sheepSvg(one.sheep, FOLDER, moving);
  if (one.prop) return `<img class="prop" src="${FOLDER}${one.prop}.webp" alt="">`;
  if (one.crowd) return CROWD;
  const fill = `var(--${one.color})`;
  if (one.hanja) return badge(middle(one.hanja, 62, ON[one.color], 'lang="ko-Hani"'), fill);
  if (one.arrow !== undefined) return badge(`<path transform="rotate(${one.arrow} 60 60)" fill="#fff" d="M60 24l27 34H71v36H49V58H33z"/>`, fill);
  return `<svg viewBox="0 0 160 70"><rect x="3" y="3" width="154" height="64" rx="32" fill="${fill}" stroke="#fff" stroke-width="6"/><text x="80" y="48" text-anchor="middle" font-weight="600" font-size="36" letter-spacing="-1.5" fill="${ON[one.color]}">${one.word}</text></svg>`;
};
export const thumb = (pose) => `<span class="thumb film"><img src="${FOLDER}sheep-${pose}.webp" alt=""></span>`;
export const stickers = (list, moving) => `<div class="stickers${moving ? " moving" : ""}" aria-hidden="true">${list.map((one, i) => `<div class="stick" style="--x:${one.x};--y:${one.y};--w:${one.width};--turn:${one.turn};--n:${i}">${body(one, moving)}</div>`).join("")}</div>`;
