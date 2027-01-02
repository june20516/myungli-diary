// 장의 머리: 왼쪽에 제목, 오른쪽에 양. 값 그림과 풀이는 언제나 흰 바탕에 둡니다(design README "리포트").
import type { CSSProperties, ReactNode } from "react";
import { CHAPTERS, type Chapter } from "../stickers/props.ts";
import { Stickers } from "../stickers/stickers.tsx";
import type { TopicName } from "./types.ts";

/** 색의 값은 design의 body.css에 있습니다. 어느 머리에 어느 색을 쓸지는 여기서만 정합니다. */
export type Ground = "violet" | "sun" | "mint" | "night";
/** 먹색 글자를 얹는 밝은 바탕. 나머지는 흰 글자입니다. */
const LIGHT: readonly Ground[] = ["sun", "mint"];

export const TOPIC_GROUND: Readonly<Record<TopicName, Ground>> = { work: "violet", money: "sun", people: "mint", rest: "night" };
export const DECADE_GROUND: Ground = "sun";
export const CALENDAR_GROUND: Ground = "mint";
const TAG_GROUNDS = ["violet", "sun", "mint", "night"] as const;
/** 갈래가 같은 색이 맞붙지 않게 차례로 정합니다. */
export const tagGround = (index: number): Ground => TAG_GROUNDS[index % TAG_GROUNDS.length] ?? "violet";

/** 무지갯빛 막은 장마다 다른 곳을 잘라 색이 다릅니다. */
const FILM_CUTS = { born: "0% 0%", theme: "100% 20%", months: "0% 55%", best: "100% 75%", trip: "50% 100%", promise: "0% 100%", rarity: "60% 0%", special: "0% 0%", end: "0% 0%" } as const;
export type FilmCut = keyof typeof FILM_CUTS;

export function groundLook(ground: Ground) {
  return { className: LIGHT.includes(ground) ? "on-ink" : "", style: { "--ground": `var(--${ground})` } as CSSProperties };
}

function bandLook(ground: Ground) {
  const { className, style } = groundLook(ground);
  return { className: className === "" ? "band" : `band ${className}`, style };
}

export function Band({ ground, children }: { readonly ground: Ground; readonly children: ReactNode }) {
  return <div {...bandLook(ground)}>{children}</div>;
}

export function ChapterSheep({ chapter, prop }: { readonly chapter: Chapter; readonly prop?: string }) {
  return <Stickers picture={{ kind: "chapter", sheep: CHAPTERS[chapter], prop }} moving={false} />;
}

/** 색을 정하면 색 띠, 자를 곳(cut)을 정하면 막입니다. */
export type HeadLook = { readonly ground: Ground } | { readonly cut: FilmCut };

export function Head({ sheep, children, ...look }: { readonly sheep: ReactNode; readonly children: ReactNode } & HeadLook) {
  const { className, style } = "ground" in look ? bandLook(look.ground) : { className: "film", style: { "--at": FILM_CUTS[look.cut] } as CSSProperties };
  return <div className={`head ${className}`} style={style}><div className="words">{children}</div>{sheep}</div>;
}
