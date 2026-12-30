// 그림책 양. 그림은 그대로 두고 눈꺼풀과 오물거리는 입만 덧그려 움직입니다.
import type { ReactNode } from "react";
import type { Pose } from "./cast.ts";

const PICTURES = import.meta.glob<string>("@design/web/toss/story/sheep/*.webp", { eager: true, query: "?url", import: "default" });
const pictureOf = (pose: Pose) => Object.entries(PICTURES).find(([path]) => path.endsWith(`/${pose}.webp`))?.[1];

const LINE = "#50201f";
const FACE = "#fce0c9";

function Lid({ x, y }: { readonly x: number; readonly y: number }) {
  return (
    <g className="lid">
      <ellipse cx={x} cy={y} rx="37" ry="27" fill={FACE} />
      <path d={`M${String(x - 24)} ${String(y)}q24 19 48 0`} fill="none" stroke={LINE} strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

function ChewingMouth() {
  return (
    <>
      <ellipse cx="231" cy="304" rx="52" ry="24" fill={FACE} />
      {/* 원래 입에서 남는 잔점 둘 */}
      <circle cx="261" cy="284" r="6" fill={FACE} />
      <circle cx="264" cy="323" r="6" fill={FACE} />
      <path className="chew" d="M196 296q12 17 26 1q14 17 30 0" fill="none" stroke={LINE} strokeWidth="6" strokeLinecap="round" />
    </>
  );
}

/** 덧그림의 자리는 흰 테두리(26)를 뺀 그림의 좌표입니다. */
const FACES: Partial<Record<Pose, { readonly viewBox: string; readonly face: ReactNode }>> = {
  front: { viewBox: "-26 -26 692 781", face: <><Lid x={226} y={289} /><Lid x={408} y={289} /></> },
  side: { viewBox: "-26 -26 692 673", face: <><Lid x={166} y={246} /><Lid x={304} y={246} /><ChewingMouth /></> },
};

export function Sheep({ pose }: { readonly pose: Pose }) {
  const moving = FACES[pose];
  return (
    <div className="sheep">
      <img src={pictureOf(pose)} alt="" />
      {moving !== undefined && <svg viewBox={moving.viewBox}>{moving.face}</svg>}
    </div>
  );
}
