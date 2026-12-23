import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';

import { placeholderSheet } from './placeholder-screen';
import { useOpenScreen } from './use-open-screen';

import { datedPathOf, diaryPathOf } from '@/core/ia/dated-path';
import { useSheets } from '@/design/components/frame/sheet-host';
import { refetchDiariesOf } from '@/features/diary/application/diary-queries';
import type { TodayExits } from '@/features/today/presentation/today-exits';

/** 오늘 화면에서 여는 화면과 시트. */
export function useTodayExits(): TodayExits {
  const sheets = useSheets();
  const openScreen = useOpenScreen();
  const refetchOnReturn = useOnReturn();
  const client = useQueryClient();
  return {
    // 시트들의 내용은 4-3 ②와 ③, 4-5, 4-7에서 잇습니다.
    explain: () => sheets.open(placeholderSheet('explain-sheet')),
    evidence: () => sheets.open(placeholderSheet('evidence-sheet')),
    tag: () => sheets.open(placeholderSheet('tag-sheet')),
    sharePreview: () => sheets.open(placeholderSheet('share-preview')),
    daySheet: () => sheets.open(placeholderSheet('day-sheet')),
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
