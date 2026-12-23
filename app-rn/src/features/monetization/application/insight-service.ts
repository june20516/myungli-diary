import { createStore } from 'zustand/vanilla';

import type { EntitlementsRepository } from '../data/entitlements-repository';

import { createInsightGrants, currentInsight } from './insight-access';

import type { components } from '@/core/api/gen/schema';
import type { Clock } from '@/core/clock/clock';

type Schemas = components['schemas'];
type Insight = Schemas['Insight'];

/** 타이머가 한 번에 기다리는 최대 시간. 광고 제거권의 남은 기간은 타이머의 상한(약 24일)을 넘습니다. */
const MAX_WAIT_MS = 24 * 60 * 60 * 1000;

/** 진입할 때 받아 둔 내 정보. 로그아웃하면 null입니다. */
export interface MeSource {
  read(): Schemas['Me'] | null;
  subscribe(onChange: () => void): () => void;
}

export type InsightService = ReturnType<typeof createInsightService>;

/** 한 계정의 근거와 해석 열람 권한(D60, D118). 권한은 server만 줍니다. */
export function createInsightService(options: {
  accountId: string;
  me: MeSource;
  entitlements: EntitlementsRepository;
  clock: Clock;
}) {
  const { accountId, me, entitlements, clock } = options;
  const grants = createInsightGrants();
  const current = createStore<Insight | null>(() => null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** 지금 권한을 다시 고르고, 끝나는 때에 다시 부르게 합니다. */
  function update(): void {
    clearTimeout(timer);
    const now = clock.now().getTime();
    const insight = currentInsight(me.read(), grants.store.getState(), now);
    current.setState(insight, true);
    if (insight?.expiresAt === undefined || !clock.advances) return;
    timer = setTimeout(update, Math.min(Date.parse(insight.expiresAt) - now, MAX_WAIT_MS));
  }

  update();
  const stops = [me.subscribe(update), grants.store.subscribe(update)];

  return {
    /** 지금 쓸 수 있는 권한. 없으면 null이고, 끝나는 때에 스스로 바뀝니다. */
    current,

    /** 이용권을 물어 근거 열람 권한이 있는지 봅니다. 있으면 `current`에도 남습니다. */
    async ask(): Promise<boolean> {
      const { insight } = await entitlements.fetch();
      grants.record(accountId, insight);
      return insight.active;
    },

    stop(): void {
      clearTimeout(timer);
      for (const stop of stops) stop();
    },
  };
}
