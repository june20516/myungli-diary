// 첫머리의 바탕. 장면과 글을 모르므로, 방향이 바뀌면 design의 film.js와 이 파일만 바꿉니다(AQ9-R6).
import { startFilm } from "@design/web/toss/story/film.js";
import { useEffect, useRef, useState, type CSSProperties } from "react";

type Film = NonNullable<ReturnType<typeof startFilm>>;

function FlowingFilm({ at, calm, onUnavailable }: { readonly at: number; readonly calm: number; readonly onUnavailable: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<Film | null>(null);
  useEffect(() => {
    const target = canvas.current;
    if (target === null) return;
    film.current = startFilm(target);
    if (film.current === null) onUnavailable();
    // 기기가 그래픽을 거두어 가면 멈춘 막으로 돌아갑니다.
    target.addEventListener("webglcontextlost", onUnavailable);
    return () => {
      target.removeEventListener("webglcontextlost", onUnavailable);
      film.current?.stop();
      film.current = null;
    };
  }, [onUnavailable]);
  useEffect(() => { film.current?.show(at, calm); }, [at, calm]);
  return <canvas ref={canvas} />;
}

/** 움직이지 않거나 WebGL을 받지 못하면 멈춘 막(story.css의 .film)만 보입니다. */
export function Backdrop({ moving, at, calm }: { readonly moving: boolean; readonly at: number; readonly calm: number }) {
  const [available, setAvailable] = useState(true);
  const [onUnavailable] = useState(() => () => { setAvailable(false); });
  const flowing = moving && available;
  return (
    <div className="film" data-picture={flowing ? "moving" : "still"} style={{ "--calm": calm } as CSSProperties} aria-hidden="true">
      {flowing && <FlowingFilm at={at} calm={calm} onUnavailable={onUnavailable} />}
    </div>
  );
}
