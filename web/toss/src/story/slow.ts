// 첫머리가 끊기는 기기인지 재어, 끊기면 멈춘 그림으로 바꾸게 합니다(#2037).
import { useEffect } from "react";

const WINDOW_MS = 1_000;
/** 앱을 막 켠 뒤 2~3초는 빠른 기기도 끊깁니다. 그래서 잇따라 이만큼 끊길 때만 느린 기기로 봅니다. */
const SLOW_WINDOWS = 4;
/** 배터리를 아끼느라 초당 30장만 그리는 기기(33ms)는 느린 것으로 보지 않습니다. */
const SLOW_FRAME_MS = 42;
/** 1초 가운데 느린 장에 쓴 시간이 이보다 많으면 끊긴 것입니다. */
const SLOW_SHARE = 0.3;

type Pace = "smooth" | "slow" | "unsure";

/** 화면이 새로 그려진 간격(ms)으로 봅니다. 1초라도 매끄러우면 smooth입니다. */
export function paceOf(gaps: readonly number[]): Pace {
  let windows = 0;
  let total = 0;
  let slow = 0;
  for (const gap of gaps) {
    total += gap;
    if (gap > SLOW_FRAME_MS) slow += gap;
    if (total < WINDOW_MS) continue;
    if (slow <= total * SLOW_SHARE) return "smooth";
    windows += 1;
    if (windows === SLOW_WINDOWS) return "slow";
    total = 0;
    slow = 0;
  }
  return "unsure";
}

/** watching인 동안 재다가, 느리면 onSlow를 부릅니다. 화면이 가려지면 처음부터 다시 잽니다. */
export function useSlowWatch(watching: boolean, onSlow: () => void): void {
  useEffect(() => {
    if (!watching) return;
    let request = 0;
    let before: number | null = null;
    let gaps: number[] = [];
    const tick = (now: number) => {
      if (before !== null) gaps.push(now - before);
      before = now;
      const pace = paceOf(gaps);
      if (pace === "unsure") request = requestAnimationFrame(tick);
      if (pace === "slow") onSlow();
    };
    const restart = () => {
      cancelAnimationFrame(request);
      before = null;
      gaps = [];
      if (!document.hidden) request = requestAnimationFrame(tick);
    };
    restart();
    document.addEventListener("visibilitychange", restart);
    return () => {
      cancelAnimationFrame(request);
      document.removeEventListener("visibilitychange", restart);
    };
  }, [watching, onSlow]);
}
