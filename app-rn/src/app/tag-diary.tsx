import { useLocalSearchParams } from 'expo-router';

import { firstOf } from '@/core/ia/dated-path';
import { tagsInPages, useDiaryPages } from '@/features/diary/application/use-diary-pages';
import type { DiaryDayContext } from '@/features/diary/presentation/diary-days';
import {
  TagDiaryEmpty,
  TagDiaryList,
  TagDiaryScreen,
} from '@/features/diary/presentation/tag-diary-screen';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useDiaryDays, useReportTagGaps } from '@/shell/use-diary-days';

export default function TagDiaryRoute() {
  const tag = firstOf(useLocalSearchParams<{ tag?: string | string[] }>().tag) ?? '';
  return <AccountScreen>{(account) => <TagDiary account={account} tag={tag} />}</AccountScreen>;
}

/** 태그 없이 열면(잘못된 링크) 목록을 묻지 않고 빈 안내만 둡니다. */
function TagDiary({ account, tag }: { account: AccountServices; tag: string }) {
  const days = useDiaryDays(account);
  return (
    <TagDiaryScreen tag={tag} names={days.names} explain={days.explain}>
      {tag === '' ? <TagDiaryEmpty /> : <TaggedDiaries account={account} tag={tag} days={days} />}
    </TagDiaryScreen>
  );
}

function TaggedDiaries({
  account: { diaries },
  tag,
  days,
}: {
  account: AccountServices;
  tag: string;
  days: DiaryDayContext;
}) {
  const { state, nextPage, reload, loadMore } = useDiaryPages(diaries, tag);
  useReportTagGaps(tagsInPages(state.data), days.names);
  return (
    <TagDiaryList
      {...days}
      hiddenTag={tag}
      state={state}
      onRetry={reload}
      nextPage={nextPage}
      onLoadMore={loadMore}
    />
  );
}
