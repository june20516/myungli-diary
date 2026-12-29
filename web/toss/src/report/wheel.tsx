// 한 해 무늬(design web/toss/pattern.js의 wheel). 점 하나가 하루이고 60일에 한 바퀴를 돕니다.
import { memo, type CSSProperties } from "react";
import type { LuckLevel } from "./types.ts";

const FILL: Readonly<Record<LuckLevel, string>> = {
  very_good: "var(--toss-pattern-great)",
  good: "var(--toss-pattern-good)",
  neutral: "var(--toss-pattern-plain)",
  caution: "var(--toss-pattern-caution)",
};
const SIZE = 320;
const INNER = 50;
const PITCH = 16.6;
const CYCLE = 60;
const DAYS = 366;

/** 등급을 아직 모르는 무늬 */
export const PLAIN_YEAR: readonly LuckLevel[] = Array.from({ length: DAYS }, () => "neutral");

const LETTERS: Readonly<Record<string, LuckLevel>> = { v: "very_good", g: "good", c: "caution" };

/** 목록의 dayLevels를 무늬로. 없으면 빈 무늬입니다. */
export function levelsOf(dayLevels: string | undefined): readonly LuckLevel[] {
  return dayLevels === undefined ? PLAIN_YEAR : [...dayLevels].map((letter) => LETTERS[letter] ?? "neutral");
}

function dot(index: number) {
  const angle = ((index % CYCLE) / CYCLE) * 2 * Math.PI - Math.PI / 2;
  const radius = INNER + (index / CYCLE) * PITCH;
  return {
    cx: (SIZE / 2 + radius * Math.cos(angle)).toFixed(2),
    cy: (SIZE / 2 + radius * Math.sin(angle)).toFixed(2),
    r: (Math.min((2 * Math.PI * radius) / CYCLE, PITCH) * 0.42).toFixed(2),
  };
}

export const Wheel = memo(function Wheel({ levels }: { readonly levels: readonly LuckLevel[] }) {
  return (
    <svg className="wheel" viewBox={`0 0 ${String(SIZE)} ${String(SIZE)}`} aria-hidden="true">
      {levels.map((level, index) => <circle key={index} {...dot(index)} fill={FILL[level]} style={{ "--i": index } as CSSProperties} />)}
    </svg>
  );
});
