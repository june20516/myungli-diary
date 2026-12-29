// 화면 끝까지 채운 색 띠. 제목과 그림만 놓이고, 풀이는 언제나 흰 바탕에 둡니다(design README "리포트").
import type { CSSProperties, ReactNode } from "react";
import type { TopicName } from "./types.ts";

/** 색의 값은 design의 report.css에 있습니다. 어느 띠에 어느 색을 쓸지는 여기서만 정합니다. */
type Ground = "night" | "hot" | "blue" | "sun" | "mint" | "violet";
/** 본문색 글자를 얹는 밝은 바탕. 나머지는 흰 글자입니다. */
const LIGHT: readonly Ground[] = ["hot", "sun", "mint"];

export const TOPIC_GROUND: Readonly<Record<TopicName, Ground>> = { work: "blue", money: "sun", people: "hot", rest: "mint" };
export const THEME_GROUND: Ground = "hot";
export const MONTHS_GROUND: Ground = "sun";
export const BEST_GROUND: Ground = "hot";
export const TRIP_GROUND: Ground = "blue";
export const RARITY_GROUND: Ground = "night";
const TAG_GROUNDS = ["violet", "mint", "sun", "blue"] as const;
/** 갈래가 같은 색이 맞붙지 않게 차례로 정합니다. */
export const tagGround = (index: number): Ground => TAG_GROUNDS[index % TAG_GROUNDS.length] ?? "violet";

export function Band({ ground, children }: { readonly ground: Ground; readonly children: ReactNode }) {
  return <div className={LIGHT.includes(ground) ? "band on-ink" : "band"} style={{ "--ground": `var(--${ground})` } as CSSProperties}>{children}</div>;
}
