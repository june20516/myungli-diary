import { Box, story } from '../../story';

import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import {
  type Purchase,
  PurchaseRowGroup,
  PurchaseRowGroupSkeleton,
} from '@/design/components/action/purchase-row';

export default { title: '동작/purchase-row' };

function Purchases() {
  const messages = useMessages();
  const language = useLanguage();
  const start = formatDate(language, 'yMd', { year: 2026, month: 10, day: 13 });
  const end = formatDate(language, 'yMd', { year: 2026, month: 11, day: 13 });
  const bought = {
    product: messages.purchaseProductAdFreeMonth,
    purchased: messages.purchaseMetaPurchased({ date: start }),
  };
  const lasting = { ...bought, period: messages.purchaseMetaPeriod({ start, end }) };
  const rows: readonly Purchase[] = [
    { ...lasting, status: messages.purchaseStatusActive, isActive: true },
    { ...lasting, status: messages.purchaseStatusPending },
    { ...lasting, status: messages.purchaseStatusExpired },
    { ...bought, status: messages.purchaseStatusRefunded },
    bought,
  ];
  return <PurchaseRowGroup rows={rows} />;
}

export const Group = story('묶음', () => (
  <Box>
    <Purchases />
  </Box>
));

export const Loading = story('loading', () => (
  <Box>
    <PurchaseRowGroupSkeleton />
  </Box>
));
