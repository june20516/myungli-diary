import { useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import type { AccountServices } from './account-services';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useGoBack } from '@/core/navigation/go-back';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { useToast } from '@/design/components/feedback/toast';
import { isDiaryGone } from '@/features/diary/application/diary-removal';

/** 뒤로 가기로 화면을 닫는 동작. 로그아웃처럼 앱이 화면을 걷는 것은 막지 않습니다. */
const goingBack: ReadonlySet<string> = new Set(['GO_BACK', 'POP']);

/** 확인을 받고 일기를 지운 뒤 앞 화면으로 돌아갑니다(A50). 지우는 동안에는 뒤로 갈 수 없습니다. */
export function useRemoveDiary({
  removeDiary,
}: AccountServices): (diary: components['schemas']['Diary']) => Promise<void> {
  const messages = useMessages();
  const dialogs = useDialogs();
  const showToast = useToast();
  const router = useRouter();
  const goBack = useGoBack();
  const navigation = useNavigation();
  const isAsking = useRef(false);
  const [isRemoving, setRemoving] = useState(false);
  const allowLeaving = usePreventRemove(isRemoving, ({ data, repeat }) => {
    if (goingBack.has(data.action.type)) return;
    setRemoving(false);
    repeat();
  });

  return async (diary) => {
    if (isAsking.current || isRemoving) return;
    isAsking.current = true;
    const isConfirmed = await dialogs.ask({
      variant: 'destructive',
      title: messages.diaryViewDeleteConfirm,
      confirm: messages.diaryViewDeleteConfirmDelete,
      cancel: messages.diaryViewDeleteConfirmCancel,
      testID: 'diary-view.delete.confirm',
    });
    isAsking.current = false;
    if (!isConfirmed || !navigation.isFocused()) return;

    setRemoving(true);
    const failure = await removeDiary(diary).then(() => null, appErrorOf);
    setRemoving(false);
    allowLeaving();
    if (!navigation.isFocused()) return;

    showToast(failure ? errorMessage(messages, failure) : messages.diaryViewDeleted);
    if (failure && !isDiaryGone(failure)) return;
    if (goBack) goBack();
    else router.replace(pathOf('diary-list'));
  };
}
