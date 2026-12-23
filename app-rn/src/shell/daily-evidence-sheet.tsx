import { useQuery } from '@tanstack/react-query';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';

import type { CalendarDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { createEvidenceUnlock } from '@/features/depth/application/evidence-unlock';
import type { EvidenceRequest } from '@/features/depth/model/depth-content';
import { evidenceContentOf } from '@/features/depth/model/evidence-content';
import { EvidenceSheet } from '@/features/depth/presentation/evidence-sheet';
import { dailySlotText } from '@/features/today/model/daily-slots';

/**
 * 하루 응답의 근거 시트. 시트를 연 날의 응답을 봅니다. 연 채 자정을 넘기면 광고로 풀 수 없습니다. 풀어도 다시
 * 받는 것은 새 오늘이기 때문입니다(A141).
 */
export function DailyEvidenceSheet({
  account,
  request: { origin, tags, sentence },
  onPass,
}: {
  account: AccountServices;
  request: EvidenceRequest;
  onPass: () => void;
}) {
  const { rewardedAds, reporter } = useAppServices();
  const { accountId, saju, today, insight } = account;
  const { opened } = origin.subject;
  const source = today.sourceOf(opened.date as CalendarDate);
  // 받는 것은 오늘 화면이 하고, 여기서는 다시 받은 값을 따라가기만 합니다.
  const { data: live } = useQuery({ ...saju.optionsOf(source), enabled: false });
  const daily = live?.response ?? opened;
  return (
    <EvidenceSheet
      status={{ access: daily.evidenceAccess, canWatchAd: useToday() === opened.date }}
      content={evidenceContentOf(dailySlotText(daily, origin.slotId))}
      tags={tags}
      sentence={sentence}
      insight={insight}
      onPass={onPass}
      createUnlock={(status) =>
        createEvidenceUnlock({
          status,
          reload: async () => {
            await saju.refreshQuietly(source);
            return saju.viewOf(source)?.response.evidenceAccess ?? 'locked';
          },
          loadAd: () => rewardedAds.load(accountId),
          askInsight: () => insight.ask(),
          onUnlocked: () => void account.unlockOthers(),
          reporter,
        })
      }
    />
  );
}
