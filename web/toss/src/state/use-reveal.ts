import { useEffect, useRef } from "react";

/**
 * 알림이 생기면 그것을 담은 아래 띠가 보이게 화면을 옮깁니다.
 * 띠가 붙어 있으면 이미 보이므로 움직이지 않습니다. 글자를 키운 작은 화면에서는 띠가 글 끝에 있어 필요합니다.
 */
export function useReveal(shown: boolean) {
  const dock = useRef<HTMLDivElement>(null);
  useEffect(() => { if (shown) dock.current?.scrollIntoView({ block: "nearest" }); }, [shown]);
  return dock;
}
