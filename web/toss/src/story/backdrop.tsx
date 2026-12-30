// 첫머리의 바탕. 장면과 글을 모르므로, 방향이 바뀌면 이 파일과 film.ts만 바꿉니다(AQ9-R6).
import { useEffect, useRef, useState } from "react";
import { startFilm, type Film } from "./film.ts";
import type { StoryMode } from "./mode.ts";

export function wantsMotion(mode: StoryMode): boolean {
  return mode === "moving" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 멈춘 그림에서 시작하고, 움직일 수 있을 때만 바꿉니다. WebGL을 받지 못하면 멈춘 그림 그대로입니다. */
export function Backdrop({ moving: wanted, at }: { readonly moving: boolean; readonly at: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<Film | null>(null);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (canvas.current === null || !wanted) return;
    const started = startFilm(canvas.current, () => { setMoving(false); });
    film.current = started;
    setMoving(started !== null);
    return () => { started?.stop(); film.current = null; setMoving(false); };
  }, [wanted]);
  useEffect(() => { film.current?.slideTo(at); }, [at, moving]);
  return (
    <div className="story-backdrop" data-picture={moving ? "moving" : "still"} aria-hidden="true">
      <canvas ref={canvas} data-ready={moving} />
    </div>
  );
}
