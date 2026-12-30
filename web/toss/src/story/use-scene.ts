import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

interface SceneState {
  readonly scene: number;
}

/** 지금 장면. 장면마다 이동 기록이 하나씩 있어, 뒤로 가기가 앞 장면으로 갑니다. */
export function useScene() {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const at = (state as SceneState | null)?.scene ?? 0;

  /** 다음 장면은 기록을 하나 쌓고, 앞 장면은 쌓은 기록으로 돌아갑니다. */
  const goTo = useCallback((scene: number) => {
    if (scene > at) void navigate(pathname, { state: { scene } satisfies SceneState });
    if (scene < at) void navigate(scene - at);
  }, [navigate, pathname, at]);

  /** 쌓은 장면의 기록을 되돌립니다. 다시 보기이면 그 앞의 본문까지 갑니다. */
  const leave = useCallback((replaying: boolean) => {
    const steps = at + (replaying ? 1 : 0);
    if (steps > 0) void navigate(-steps);
  }, [navigate, at]);

  return { at, goTo, leave };
}
