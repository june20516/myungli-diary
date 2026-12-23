import type { AccountServices } from './account-services';
import { placeholderSheet } from './placeholder-screen';
import { useDaySheet } from './use-day-sheet';
import { useDepthSheets } from './use-depth-sheets';
import { useDiaryExits } from './use-diary-exits';

import { useSheets } from '@/design/components/frame/sheet-host';
import type { TodayExits } from '@/features/today/presentation/today-exits';

/** 오늘 화면에서 여는 화면과 시트. */
export function useTodayExits(account: AccountServices): TodayExits {
  const sheets = useSheets();
  return {
    ...useDepthSheets(account),
    ...useDiaryExits(),
    daySheet: useDaySheet(account),
    // 내용은 4-7에서 잇습니다.
    sharePreview: () => sheets.open(placeholderSheet('share-preview')),
  };
}
