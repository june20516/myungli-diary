/** 진입 계산 전에 열려던 위치(딥링크, 알림)를 기억했다가 계산 뒤 한 번 돌려줍니다. */
export interface PendingDestination {
  /** 경로와 query를 기억합니다. 앞서 기억한 것은 버립니다. */
  remember: (location: string) => void;
  /** 기억한 위치를 꺼내고 비웁니다. */
  take: () => string | null;
}

export function createPendingDestination(): PendingDestination {
  let destination: string | null = null;
  return {
    remember: (location) => {
      destination = location;
    },
    take: () => {
      const taken = destination;
      destination = null;
      return taken;
    },
  };
}
