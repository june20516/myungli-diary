import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useId, useRef, useState } from 'react';

import { appErrorOf } from '@/core/api/app-error';
import { useToday } from '@/core/clock/clock-context';
import { diaryPathOf } from '@/core/ia/dated-path';
import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useGoBack } from '@/core/navigation/go-back';
import { useSwapScreen } from '@/core/navigation/swap-screen';
import { isConnectivityError } from '@/core/storage/cache-first';
import { useToast } from '@/design/components/feedback/toast';
import { diaryEditTargetOf } from '@/features/diary/model/diary-edit-target';
import {
  DiaryEditScreen,
  type DiaryEditScreenHandle,
  useDiaryEditState,
} from '@/features/diary/presentation/diary-edit-screen';
import { diaryTagsOf } from '@/features/diary/presentation/diary-tags';
import { AccountScreen } from '@/shell/account-screen';
import type { AccountServices } from '@/shell/account-services';
import { useDepthSheets } from '@/shell/use-depth-sheets';
import { useGlossary } from '@/shell/use-diary-days';
import { useHoldGoingBack } from '@/shell/use-hold-going-back';

export default function DiaryEditRoute() {
  return <AccountScreen>{(account) => <DiaryEdit account={account} />}</AccountScreen>;
}

function DiaryEdit({ account }: { account: AccountServices }) {
  const query = useLocalSearchParams<{ id?: string | string[]; date?: string | string[] }>();
  const today = useToday();
  // 자정을 넘겨도 처음 연 날의 일기입니다.
  const [target] = useState(() => diaryEditTargetOf(query, today));
  const opened = useQuery({
    // 화면마다 따로 씁니다. 받아 둔 값을 나눠 쓰지 않습니다.
    queryKey: ['diary-edit', useId()],
    queryFn: () => account.openDiaryEditor(target),
    structuralSharing: false,
  });
  const editor = opened.data;
  useEffect(() => () => editor?.leave(), [editor]);

  const messages = useMessages();
  const showToast = useToast();
  const router = useRouter();
  const swapScreen = useSwapScreen();
  const navigation = useNavigation();
  const goBack = useGoBack();
  const screen = useRef<DiaryEditScreenHandle>(null);
  const names = useGlossary(account);
  const { explain } = useDepthSheets(account);
  const isSaving = useDiaryEditState(editor)?.savedTo === 'saving';
  useHoldGoingBack(isSaving);

  async function save(): Promise<void> {
    const result = await editor?.save().catch(appErrorOf);
    if (!result || !navigation.isFocused()) return;
    if (result instanceof Error) {
      // 연결하지 못한 것은 화면의 배너가 알립니다.
      if (!isConnectivityError(result)) showToast(errorMessage(messages, result));
      return;
    }
    await screen.current?.celebrate(diaryTagsOf(result.tags.featured, names, explain));
    if (!navigation.isFocused()) return;
    showToast(messages.diaryEditSavedTags);
    swapScreen(diaryPathOf('diary-view', result.id));
  }

  return (
    <DiaryEditScreen
      ref={screen}
      state={opened}
      onRetry={opened.refetch}
      newDate={target.kind === 'new' ? target.date : undefined}
      onBack={() => {
        if (goBack) goBack();
        else if (!isSaving) router.replace(pathOf('diary-list'));
      }}
      onSave={() => void save()}
    />
  );
}
