// 넘겨 보는 첫머리. 저절로 넘어가지 않습니다. 화면 누르기, 밀기, 아래 버튼, 방향키가 같은 일을 합니다.
import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from "react";
import { t } from "../copy/ko.ts";
import { StretchDate } from "../report/board.tsx";
import { MonthSign } from "../report/cells.tsx";
import { Stickers } from "../stickers/stickers.tsx";
import { Backdrop } from "./backdrop.tsx";
import type { StoryMode } from "../switches.ts";
import type { Scene } from "./scenes.ts";
import { useSlowWatch } from "./slow.ts";

const SWIPE_PX = 40;

/** 밀면 다음(1)이나 이전(-1), 누르면 왼쪽 3분의 1이 이전입니다. */
function useTurnByTouch(turn: (step: 1 | -1) => void) {
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDown: (event: PointerEvent) => { startX.current = event.clientX; swiped.current = false; },
    onPointerCancel: () => { startX.current = null; },
    onPointerUp: (event: PointerEvent) => {
      if (startX.current === null) return;
      const moved = event.clientX - startX.current;
      startX.current = null;
      if (Math.abs(moved) < SWIPE_PX) return;
      swiped.current = true;
      turn(moved < 0 ? 1 : -1);
    },
    onClick: (event: MouseEvent) => {
      // 마우스로 밀면 click도 함께 옵니다.
      if (swiped.current || (event.target as Element).closest("button") !== null) return;
      turn(event.clientX < window.innerWidth / 3 ? -1 : 1);
    },
  };
}

function Words({ scene, title }: { readonly scene: Scene; readonly title: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="story-words">
      {scene.over !== undefined && <p className="over">{scene.over}</p>}
      <h1 ref={title} tabIndex={-1} className={scene.long === true ? "long" : undefined}>{typeof scene.title === "string" ? scene.title : <StretchDate stretch={scene.title} />}</h1>
      {scene.dates !== undefined && scene.dates.length > 0 && <p className="dates">{scene.dates.map((stretch) => <span key={stretch.start}><StretchDate stretch={stretch} /></span>)}{scene.except !== undefined && <span><small>{scene.except}</small></span>}{scene.datesLeft !== undefined && scene.datesLeft > 0 && <span><small>{t("toss-report.special.all.count.label", { n: scene.datesLeft })}</small></span>}</p>}
      {scene.months !== undefined && scene.months.length > 0 && <p className="two-months-big">{scene.months.map(({ flow, label, name }) => <span key={label}>{flow !== undefined && <MonthSign tone={flow} />}{label} <b>{name}</b></span>)}</p>}
      {scene.line !== undefined && <p className="line">{scene.line}</p>}
      {scene.rare !== undefined && <p className="rare">{scene.rare}</p>}
      {scene.estimate !== undefined && <p className="estimate">{scene.estimate}</p>}
    </div>
  );
}

interface StoryProps {
  readonly scenes: readonly Scene[];
  readonly mode: StoryMode;
  readonly at: number;
  readonly goTo: (scene: number) => void;
  readonly onDone: () => void;
}

export function Story({ scenes, mode, at, goTo, onDone }: StoryProps) {
  const [moving, setMoving] = useState(() => mode === "moving" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /** 직접 끄거나 켠 뒤에는 느려도 저절로 바꾸지 않습니다. */
  const [chosen, setChosen] = useState(false);
  useSlowWatch(moving && !chosen, useCallback(() => { setMoving(false); }, []));
  const title = useRef<HTMLHeadingElement>(null);
  const last = scenes.length - 1;
  const turn = (step: 1 | -1) => {
    if (at + step > last) onDone();
    else goTo(Math.max(0, at + step));
  };
  const touch = useTurnByTouch(turn);

  // 화면 낭독기가 새 장면의 제목부터 읽습니다.
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [at]);
  useEffect(() => {
    const onKey = ({ key }: KeyboardEvent) => {
      if (key === "ArrowRight") turn(1);
      if (key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); };
  });

  const scene = scenes[at];
  if (scene === undefined) return null;
  return (
    <main className="story">
      <Backdrop moving={moving} at={at} calm={scene.calm} />
      <div className="story-top">
        <div className="steps" role="img" aria-label={t("toss-story.position.label", { n: scenes.length, k: at + 1 })}>
          {scenes.map(({ key }, index) => <i key={key} className={index <= at ? "done" : undefined} />)}
        </div>
        <div className="story-tools">
          {/* 멈춘 그림으로 배포하면 켤 움직임이 없습니다. */}
          {mode === "moving" && <button type="button" onClick={() => { setMoving(!moving); setChosen(true); }}>{t(moving ? "toss-story.motion.cta.off" : "toss-story.motion.cta.on")}</button>}
          <button type="button" className="skip" onClick={onDone}>{t("toss-story.skip.cta")}</button>
        </div>
      </div>
      <div className="story-scene" {...touch}>
        <div className="stage"><Stickers key={scene.key} picture={scene.picture} moving={moving} /></div>
        <Words scene={scene} title={title} />
      </div>
      <div className="story-foot">
        {at === last && <button type="button" onClick={() => { goTo(0); }}>{t("toss-story.restart.cta")}</button>}
        {at > 0 && at < last && <button type="button" onClick={() => { turn(-1); }}>{t("toss-story.previous.cta")}</button>}
        <button type="button" className="go" onClick={() => { turn(1); }}>{t(at === last ? "toss-story.finish.cta" : "toss-story.next.cta")}</button>
      </div>
    </main>
  );
}
