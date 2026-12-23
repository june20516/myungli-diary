import { Box, noop, story } from '../../story';

import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { OfferCard } from '@/design/components/action/offer-card';

export default { title: '동작/offer-card' };

type State = 'available' | 'active' | 'purchasing' | 'offline' | 'unavailable';

function Offer({ state }: { state: State }) {
  const messages = useMessages();
  const language = useLanguage();
  const common = {
    head: messages.adFreeOfferHead,
    historyLabel: messages.adFreeHistoryCta,
    onHistory: noop,
    legalNotice: messages.adFreeLegalNotice,
    onLegal: noop,
  };
  switch (state) {
    case 'active': {
      const date = formatDate(language, 'yMMMd', { year: 2026, month: 11, day: 23 });
      return (
        <OfferCard
          {...common}
          state={state}
          statusLabel={messages.purchaseStatusActive}
          remaining={messages.adFreeStatusRemaining({ date })}
          benefit={messages.adFreeStatusBenefit}
        />
      );
    }
    case 'unavailable':
      return (
        <OfferCard {...common} state={state} unavailableNote={messages.adFreeUnavailableBody} />
      );
    case 'available':
    case 'purchasing':
    case 'offline':
      return (
        <OfferCard
          {...common}
          state={state}
          price="가격" // 공개 저장소라 가격 수치를 쓰지 않습니다.
          period={messages.adFreeOfferPeriod}
          renewal={messages.adFreeOfferRenewal}
          buyLabel={messages.adFreeBuyCta}
          onBuy={noop}
        />
      );
  }
}

const offer = (state: State) =>
  story(state, () => (
    <Box>
      <Offer state={state} />
    </Box>
  ));

export const Available = offer('available');
export const Active = offer('active');
export const Purchasing = offer('purchasing');
export const Offline = offer('offline');
export const Unavailable = offer('unavailable');
