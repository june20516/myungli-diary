import { useCallback, useEffect, useState } from "react";
import { useMatch } from "react-router";
import type { TossPort } from "../toss/port.ts";
import type { StoryMode } from "../switches.ts";
import { useScene } from "./use-scene.ts";
import { hasSeenStory, markStorySeen } from "./seen.ts";

/** 처음 열면 첫머리가 먼저이고, 다음부터는 본문이 먼저입니다. 다시 보기는 주소가 있어 뒤로 가면 본문입니다. */
export function useStory(toss: TossPort, number: string, mode: StoryMode) {
  const replaying = useMatch("/report/:number/story") !== null;
  const { at, goTo, leave } = useScene();
  const [first, setFirst] = useState<"checking" | "show" | "done">(mode === "off" ? "done" : "checking");

  useEffect(() => {
    if (mode === "off") return;
    let current = true;
    void hasSeenStory(toss, number).then((seen) => { if (current) setFirst(seen ? "done" : "show"); });
    return () => { current = false; };
  }, [toss, number, mode]);

  const finish = useCallback(() => {
    void markStorySeen(toss, number);
    setFirst("done");
    leave(replaying);
  }, [toss, number, replaying, leave]);

  return { checking: first === "checking", showing: mode !== "off" && (first === "show" || replaying), at, goTo, finish };
}
