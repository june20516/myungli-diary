import { useQuery } from '@tanstack/react-query';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';

import type { components } from '@/core/api/gen/schema';
import { isBlankText } from '@/core/api/rendered-text';
import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { useToday } from '@/core/clock/clock-context';
import { useMessages } from '@/core/l10n/messages-context';
import type { SajuSource } from '@/core/query/saju-queries';
import { createEvidenceUnlock } from '@/features/depth/application/evidence-unlock';
import type { EvidenceRequest, EvidenceSubject } from '@/features/depth/model/depth-content';
import { evidenceContentOf, yongsinBasisContentOf } from '@/features/depth/model/evidence-content';
import {
  EvidenceSheet,
  type EvidenceSheetProps,
} from '@/features/depth/presentation/evidence-sheet';
import { personalReadingOf } from '@/features/me/application/chart-query';
import { dailySlotText } from '@/features/today/model/daily-slots';

type Schemas = components['schemas'];
type SubjectOf<Kind> = Extract<EvidenceSubject, { kind: Kind }>;

interface SheetProps {
  account: AccountServices;
  request: EvidenceRequest;
  onPass: () => void;
  onClose: () => void;
}

/** 근거 시트. 근거를 담은 응답을 따라가며 그립니다. */
export function AccountEvidenceSheet(props: SheetProps) {
  const { subject } = props.request.origin;
  return subject.kind === 'daily' ? (
    <DailyEvidence {...props} subject={subject} />
  ) : (
    <ChartEvidence {...props} subject={subject} />
  );
}

/**
 * 시트를 연 날의 응답을 봅니다. 연 채 자정을 넘기면 광고로 풀 수 없습니다. 풀어도 다시 받는 것은 새 오늘이기
 * 때문입니다(A141).
 */
function DailyEvidence({
  subject: { opened },
  ...props
}: SheetProps & { subject: SubjectOf<'daily'> }) {
  const { slotId } = props.request.origin;
  return (
    <SajuEvidence
      {...props}
      source={props.account.today.sourceOf(opened.date as CalendarDate)}
      opened={opened}
      canWatchAd={useToday() === opened.date}
      contentOf={(daily) => evidenceContentOf(dailySlotText(daily, slotId))}
    />
  );
}

/** 나의 사주의 용신 판정 근거나, 표 칸에서 연 그 자리의 개인 해석입니다(A58). */
function ChartEvidence({
  subject: { opened, personal },
  ...props
}: SheetProps & { subject: SubjectOf<'chart'> }) {
  const { evidenceSheetPersonalEmpty } = useMessages();
  const contentOf = (chart: Schemas['Chart']): EvidenceSheetProps['content'] => {
    if (!personal) return yongsinBasisContentOf(chart.yongsin);
    const reading = personalReadingOf(chart, personal);
    return {
      personal: {
        texts: reading && !isBlankText(reading.text) ? [reading.text] : [],
        emptyText: evidenceSheetPersonalEmpty,
      },
    };
  };
  return (
    <SajuEvidence
      {...props}
      source={props.account.chart.sourceOf(partsOfDate(useToday()).year)}
      opened={opened}
      canWatchAd
      contentOf={contentOf}
      // 열렸는데 판정 문장이 없으면 빈 시트를 남기지 않고 사주 표로 돌아갑니다(A129 ⑤).
      onEmpty={props.onClose}
    />
  );
}

function SajuEvidence<Response extends { readonly evidenceAccess: Schemas['EvidenceAccess'] }>({
  account,
  request: { tags, sentence },
  source,
  opened,
  canWatchAd,
  contentOf,
  onPass,
  onEmpty,
}: Omit<SheetProps, 'onClose'> & {
  source: SajuSource<Response>;
  opened: Response;
  canWatchAd: boolean;
  contentOf: (response: Response) => EvidenceSheetProps['content'];
  onEmpty?: () => void;
}) {
  const { rewardedAds, reporter } = useAppServices();
  const { accountId, saju, insight } = account;
  // 받는 것은 아래 화면이 하고, 여기서는 다시 받은 값을 따라가기만 합니다.
  const { data: live } = useQuery({ ...saju.optionsOf(source), enabled: false });
  const response = live?.response ?? opened;
  return (
    <EvidenceSheet
      status={{ access: response.evidenceAccess, canWatchAd }}
      content={contentOf(response)}
      tags={tags}
      sentence={sentence}
      insight={insight}
      onPass={onPass}
      onEmpty={onEmpty}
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
