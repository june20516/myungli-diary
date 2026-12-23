import { hashKey } from '@tanstack/react-query';
import { createStore } from 'zustand/vanilla';

import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];
type Insight = Schemas['Insight'];

/** 이 실행에서 계정이 받은 근거 열람 권한. */
interface InsightGrant {
  readonly accountId: string;
  readonly insight: Insight;
}

export type InsightGrants = ReturnType<typeof createInsightGrants>;

/**
 * 이 실행에서 마지막으로 받은 활성 권한. 내 정보는 진입할 때 받아 두므로, 그 뒤 보상형 광고로 생긴 권한은
 * 이용권 응답에서 압니다.
 */
export function createInsightGrants() {
  const store = createStore<InsightGrant | null>(() => null);
  return {
    store,
    /** 활성이 아닌 답은 남기지 않습니다. 끝났는지는 `expiresAt`으로 봅니다. */
    record(accountId: string, insight: Insight): void {
      const grant = { accountId, insight };
      if (!insight.active || hashKey([grant]) === hashKey([store.getState()])) return;
      store.setState(grant, true);
    },
  };
}

/** 지금 쓸 수 있는 근거 열람 권한(D60, D118). 로그아웃했거나 권한이 없으면 null입니다. */
export const currentInsight = (
  me: Pick<Schemas['Me'], 'accountId' | 'insight'> | null,
  grant: InsightGrant | null,
  now: number,
): Insight | null =>
  me &&
  latestActive([me.insight, ...(grant?.accountId === me.accountId ? [grant.insight] : [])], now);

/** `now`에 활성인 것 가운데 가장 늦게 끝나는 권한(#952). 끝 시각이 없으면 끝나지 않는 것입니다. */
export function latestActive(insights: readonly Insight[], now: number): Insight | null {
  const [latest = null] = insights
    .filter((insight) => insight.active && endOf(insight) > now)
    .toSorted((a, b) => (endOf(a) === endOf(b) ? 0 : endOf(b) - endOf(a)));
  return latest;
}

const endOf = ({ expiresAt }: Insight): number =>
  expiresAt === undefined ? Infinity : Date.parse(expiresAt);
