import { useCallback, useEffect, useState } from "react";
import { useMatch, useNavigate } from "react-router";
import type { TossPort } from "../toss/port.ts";
import type { StoryMode } from "./mode.ts";
import { hasSeenStory, markStorySeen } from "./seen.ts";

/** 처음 열면 첫머리가 먼저이고, 다음부터는 본문이 먼저입니다. 다시 보기는 주소가 있어 뒤로 가면 본문입니다. */
export function useStory(toss: TossPort, number: string, mode: StoryMode) {
  const navigate = useNavigate();
  const replaying = useMatch("/report/:number/story") !== null;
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
    if (replaying) void navigate(-1);
  }, [toss, number, replaying, navigate]);

  return { checking: first === "checking", showing: mode !== "off" && (first === "show" || replaying), finish };
}
