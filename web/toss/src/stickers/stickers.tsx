// 스티커 목록(design의 picture.js)을 그립니다. 뜻은 글에 다 있으므로 화면 낭독기는 건너뜁니다.
import { pictureOf } from "@design/web/toss/story/picture.js";
import { sheepSvg } from "@design/web/toss/story/sheep.js";
import { memo, type CSSProperties, type ReactNode } from "react";
import { imageUrl, sheepUrl } from "./images.ts";

const INK_ON: Readonly<Record<StickerColor, string>> = { hot: "#16151c", sun: "#16151c", blue: "#fff" };

/** 둥근 물결 테두리의 원. 가운데는 (60, 60)입니다. */
function wavy(bumps: number, radius: number, depth: number): string {
  const at = (index: number, reach: number) => {
    const angle = (index / bumps) * 2 * Math.PI;
    return `${(60 + Math.cos(angle) * reach).toFixed(1)} ${(60 + Math.sin(angle) * reach).toFixed(1)}`;
  };
  const waves = Array.from({ length: bumps }, (_, index) => `Q${at(index + 0.5, radius + depth * 2)} ${at(index + 1, radius)}`);
  return `M${at(0, radius)}${waves.join("")}Z`;
}
const BADGE = wavy(14, 47, 6);
const FLEECE = wavy(9, 38, 7);

function Badge({ color, children }: { readonly color: StickerColor; readonly children: ReactNode }) {
  return <svg viewBox="0 0 120 120"><path d={BADGE} fill={`var(--${color})`} stroke="#fff" strokeWidth="6" />{children}</svg>;
}

function Ears({ fill }: { readonly fill: string }) {
  return <>{[22, 98].map((x) => <ellipse key={x} cx={x} cy="66" rx="12" ry="7" fill={fill} />)}</>;
}

/** 글 옆에 홀로 놓는 소품. alt를 주지 않으면 꾸밈입니다. */
export function PropImage({ prop, alt = "" }: { readonly prop: string; readonly alt?: string }) {
  return <img className="prop" src={imageUrl(prop)} alt={alt} />;
}

/** 흰 양의 얼굴 */
function WhiteSheep() {
  return (
    <svg viewBox="0 0 120 120">
      <g stroke="#fff" strokeWidth="14" strokeLinejoin="round"><path d={FLEECE} fill="#fff" /><Ears fill="#fff" /></g>
      <g stroke="#50201f" strokeWidth="4">
        <Ears fill="#fce0c9" />
        <path d={FLEECE} fill="#fffaf2" />
        <ellipse cx="60" cy="68" rx="25" ry="20" fill="#fce0c9" />
        <path d="M49 65v5M71 65v5M56 75q4 4 8 0" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function Word({ word, color }: { readonly word: string; readonly color: StickerColor }) {
  return (
    <svg viewBox="0 0 160 70">
      <rect x="3" y="3" width="154" height="64" rx="32" fill={`var(--${color})`} stroke="#fff" strokeWidth="6" />
      <text x="80" y="48" textAnchor="middle" fontWeight="600" fontSize="36" letterSpacing="-1.5" fill={INK_ON[color]}>{word}</text>
    </svg>
  );
}

/** 덧그린 눈꺼풀과 입, 꼬리의 자리는 design의 sheep.js가 정합니다. 그림 주소만 빌드된 이름으로 바꿉니다. */
function sheepMarkup(pose: SheepPose, moving: boolean): string {
  return sheepSvg(pose, "", moving).replaceAll(/"([\w-]+)\.webp"/g, (_, name: string) => `"${imageUrl(name)}"`);
}

function stickerBody(sticker: Sticker): ReactNode {
  if ("prop" in sticker) return <PropImage prop={sticker.prop} />;
  if ("crowd" in sticker) return <WhiteSheep />;
  if ("word" in sticker) return <Word word={sticker.word} color={sticker.color} />;
  if ("hanja" in sticker) return <Badge color={sticker.color}><text x="60" y="82.3" textAnchor="middle" fontWeight="600" fontSize="62" lang="ko-Hani" fill={INK_ON[sticker.color]}>{sticker.hanja}</text></Badge>;
  if ("arrow" in sticker) return sticker.arrow !== undefined && <Badge color={sticker.color}><path transform={`rotate(${String(sticker.arrow)} 60 60)`} fill="#fff" d="M60 24l27 34H71v36H49V58H33z" /></Badge>;
  return null;
}

export const Stickers = memo(function Stickers({ picture, moving }: { readonly picture: StickerPicture; readonly moving: boolean }) {
  return (
    <div className={moving ? "stickers moving" : "stickers"} aria-hidden="true">
      {pictureOf(picture).map((sticker, index) => {
        const place = { "--x": sticker.x, "--y": sticker.y, "--w": sticker.width, "--turn": sticker.turn, "--n": index } as CSSProperties;
        if ("sheep" in sticker) return <div key={index} className="stick" style={place} dangerouslySetInnerHTML={{ __html: sheepMarkup(sticker.sheep, moving) }} />;
        return <div key={index} className="stick" style={place}>{stickerBody(sticker)}</div>;
      })}
    </div>
  );
});

/** 첫 화면과 만드는 중의 양 */
export function SheepStage({ kind, moving }: { readonly kind: "home" | "making"; readonly moving: boolean }) {
  return <div className="sheep-stage"><Stickers picture={{ kind }} moving={moving} /></div>;
}

/** 목록과 시트의 작은 그림 */
export function SheepThumb({ pose }: { readonly pose: SheepPose }) {
  return <span className="thumb film" aria-hidden="true"><img src={sheepUrl(pose)} alt="" /></span>;
}
