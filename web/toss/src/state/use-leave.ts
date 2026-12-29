import { useCallback } from "react";
import { useNavigate } from "react-router";

/** react-router가 이동 기록의 차례를 history.state.idx에 둡니다. */
function historyIndex(): number {
  return (window.history.state as { idx?: number } | null)?.idx ?? 0;
}

/**
 * 지나온 화면을 이동 기록에서 빼고 path로 갑니다. 뒤로 가면 첫 화면입니다.
 * 결제가 끝난 뒤 입력과 결제 화면으로 돌아가지 않게 할 때 씁니다.
 */
export function useLeave(): (path: string, state?: unknown) => void {
  const navigate = useNavigate();
  return useCallback((path, state) => {
    const index = historyIndex();
    if (index === 0) {
      void navigate(path, { state });
      return;
    }
    window.addEventListener("popstate", () => { void navigate(path, { state }); }, { once: true });
    void navigate(-index);
  }, [navigate]);
}
