import { useQuery } from '@tanstack/react-query';
import { useStore } from 'zustand';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';

import { FALLBACK_TIMEZONE } from '@/core/clock/timezone';
import { useLanguage } from '@/core/l10n/messages-context';
import { profileOptions } from '@/features/profile/application/profile-queries';
import { adFreeExpiryText } from '@/features/purchase/model/purchase-labels';

/** 광고 제거 기간이 끝나는 날의 글(프로필 시간대). 이용 중이 아니면 null입니다. */
export function useAdFreeUntil({ profile }: AccountServices): string | null {
  const { entry } = useAppServices();
  const language = useLanguage();
  const adFree = useStore(entry.store, ({ snapshot }) => snapshot?.me?.adFree);
  const { data } = useQuery(profileOptions(profile));
  return adFree
    ? adFreeExpiryText(language, adFree, data?.currentTimezone ?? FALLBACK_TIMEZONE)
    : null;
}
