import { useNavigation, useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import type { AccountServices } from './account-services';
import { useHoldGoingBack } from './use-hold-going-back';

import { appErrorOf } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import { pathOf } from '@/core/ia/ia';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useGoBack } from '@/core/navigation/go-back';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { useToast } from '@/design/components/feedback/toast';
import { isDiaryGone } from '@/features/diary/application/diary-removal';

type Diary = components['schemas']['Diary'];

/**
 * 확인을 받고 일기를 지운 뒤 앞 화면으로 돌아갑니다(A50). 지우는 동안에는 뒤로 갈 수 없습니다. `removed`는
 * 지우고 있거나 지운 일기입니다. 화면은 사라질 때까지 이것을 그립니다.
 */
export function useRemoveDiary({ removeDiary }: AccountServices): {
  remove: (diary: Diary) => Promise<void>;
  removed: Diary | null;
} {
  const messages = useMessages();
  const dialogs = useDialogs();
  const showToast = useToast();
  const router = useRouter();
  const goBack = useGoBack();
  const navigation = useNavigation();
  const isAsking = useRef(false);
  const [isRemoving, setRemoving] = useState(false);
  const [removed, setRemoved] = useState<Diary | null>(null);
  const allowGoingBack = useHoldGoingBack(isRemoving);

  async function remove(diary: Diary): Promise<void> {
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
    setRemoved(diary);
    const failure = await removeDiary(diary).then(() => null, appErrorOf);
    const isStaying = failure !== null && !isDiaryGone(failure);
    setRemoving(false);
    if (isStaying) setRemoved(null);
    allowGoingBack();
    if (!navigation.isFocused()) return;

    showToast(failure ? errorMessage(messages, failure) : messages.diaryViewDeleted);
    if (isStaying) return;
    if (goBack) goBack();
    else router.replace(pathOf('diary-list'));
  }
  return { remove, removed };
}
