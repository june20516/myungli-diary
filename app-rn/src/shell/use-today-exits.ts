import type { AccountServices } from './account-services';
import { useDaySheet } from './use-day-sheet';
import { useDepthSheets } from './use-depth-sheets';
import { useDiaryExits } from './use-diary-exits';
import { useSharePreview } from './use-share-preview';

import type { TodayExits } from '@/features/today/presentation/today-exits';

/** 오늘 화면에서 여는 화면과 시트. */
export function useTodayExits(account: AccountServices): TodayExits {
  return {
    ...useDepthSheets(account),
    ...useDiaryExits(),
    daySheet: useDaySheet(account),
    sharePreview: useSharePreview(account),
  };
}
