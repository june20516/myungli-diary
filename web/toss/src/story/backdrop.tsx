// 첫머리의 바탕 그림이 들어갈 자리. design의 그림이 오면 이 파일만 바꿉니다(#1991).
import { useEffect, useRef, useState } from "react";
import type { StoryMode } from "./mode.ts";
import type { SceneKind } from "./scenes.ts";

function wantsMotion(mode: StoryMode): boolean {
  return mode === "moving" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 멈춘 그림에서 시작하고, 움직일 수 있을 때만 바꿉니다. WebGL을 받지 못하면 멈춘 그림 그대로입니다. */
export function Backdrop({ mode, scene }: { readonly mode: StoryMode; readonly scene: SceneKind }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    setMoving(wantsMotion(mode) && canvas.current?.getContext("webgl2") != null);
  }, [mode]);
  return (
    <div className="story-backdrop" data-picture={moving ? "moving" : "still"} data-scene={scene} aria-hidden="true">
      <canvas ref={canvas} hidden={!moving} />
    </div>
  );
}
