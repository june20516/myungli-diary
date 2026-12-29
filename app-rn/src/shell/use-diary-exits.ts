import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useOpenScreen } from './use-open-screen';

import type { CalendarDate } from '@/core/clock/calendar-date';
import { datedPathOf, diaryPathOf } from '@/core/ia/dated-path';
import { refetchDiariesOf } from '@/features/diary/application/diary-queries';

export interface DiaryExits {
  readonly writeDiary: (date: CalendarDate) => void;
  readonly viewDiary: (id: string) => void;
}

/** 그날의 일기를 쓰거나 봅니다. 오늘 화면과 그날 시트가 함께 씁니다. */
export function useDiaryExits(): DiaryExits {
  const openScreen = useOpenScreen();
  const refetchOnReturn = useOnReturn();
  const client = useQueryClient();
  return {
    writeDiary: (date) => {
      // 저장하지 않고 돌아와도, 그사이 다른 기기에서 쓴 일기가 보이게 다시 받습니다.
      refetchOnReturn(() => void refetchDiariesOf(client, date));
      openScreen('diary-edit', datedPathOf('diary-edit', date));
    },
    viewDiary: (id) => {
      openScreen('diary-view', diaryPathOf('diary-view', id));
    },
  };
}

/** 다음에 이 화면으로 돌아왔을 때 한 번 할 일을 정하는 함수를 줍니다. */
function useOnReturn(): (action: () => void) => void {
  const navigation = useNavigation();
  const pending = useRef<(() => void) | null>(null);
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        pending.current?.();
        pending.current = null;
      }),
    [navigation],
  );
  return (action) => {
    pending.current = action;
  };
}
