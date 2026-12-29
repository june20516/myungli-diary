import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';

import { diaryPathOf, firstOf } from '@/core/ia/dated-path';
import { useSwapScreen } from '@/core/navigation/swap-screen';
import { diaryOptions } from '@/features/diary/application/diary-queries';
import { DiaryViewScreen } from '@/features/diary/presentation/diary-view-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useDepthSheets } from '@/shell/use-depth-sheets';
import { useGlossary, useReportTagGaps } from '@/shell/use-diary-days';
import { useRemoveDiary } from '@/shell/use-remove-diary';

export default function DiaryViewRoute() {
  const id = firstOf(useLocalSearchParams<{ id?: string | string[] }>().id);
  return <AccountScreen>{(account) => <DiaryView account={account} id={id} />}</AccountScreen>;
}

function DiaryView({ account, id }: { account: AccountServices; id: string | undefined }) {
  const swapScreen = useSwapScreen();
  const diary = useQuery(diaryOptions(account.diaries, id));
  const names = useGlossary(account);
  const { explain } = useDepthSheets(account);
  const { remove, removed } = useRemoveDiary(account);
  useReportTagGaps(diary.data?.tags.featured ?? [], names);
  return (
    <DiaryViewScreen
      state={removed ? { data: removed, error: null, isFetching: false } : diary}
      onRetry={diary.refetch}
      names={names}
      explain={explain}
      // 저장하면 다시 이 자리에서 그 일기를 보입니다.
      onEdit={(opened) => {
        swapScreen(diaryPathOf('diary-edit', opened.id));
      }}
      onDelete={(opened) => void remove(opened)}
    />
  );
}
