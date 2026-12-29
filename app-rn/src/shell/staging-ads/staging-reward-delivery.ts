import { randomUUID } from 'expo-crypto';
import type { Client } from 'openapi-fetch';

import type { ApiClient } from '@/core/api/client';
import type { Clock } from '@/core/clock/clock';
import type { AdReward } from '@/core/platform/ads';

/** staging server에만 있는 경로(server S131). REST 계약에는 없습니다. */
interface StagingPaths {
  '/test/v1/billing/rewarded-ad': {
    post: {
      requestBody: {
        content: {
          'application/json': {
            transactionId: string;
            adUnit: string;
            rewardItem: string;
            timestamp: number;
          };
        };
      };
      responses: { 200: { content?: never } };
    };
  };
}

/**
 * 광고를 끝까지 본 것을 staging server에 알립니다(D101 ④). prod에서는 광고 네트워크가 알리는 값입니다. 로그인한
 * 계정이 권한을 받습니다.
 */
export async function deliverStagingReward(
  { api, clock }: { api: ApiClient; clock: Clock },
  { adUnit, item }: AdReward,
): Promise<void> {
  await (api as unknown as Client<StagingPaths>).POST('/test/v1/billing/rewarded-ad', {
    body: {
      ...{ transactionId: randomUUID(), adUnit, rewardItem: item },
      timestamp: clock.now().getTime(),
    },
  });
}
