import { useQuery } from '@tanstack/react-query';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';

import { useToday } from '@/core/clock/clock-context';
import { useLanguage } from '@/core/l10n/messages-context';
import { failedWithoutValue } from '@/design/components/feedback/screen-state';
import { useShownValue } from '@/design/interaction/shown-value';
import { diariesOnOptions } from '@/features/diary/application/diary-queries';
import { glossaryOptions } from '@/features/glossary/application/glossary-query';
import { todayStateOf } from '@/features/today/application/today-content';

/** 오늘 화면과 공유 미리보기가 함께 그리는 오늘의 값. */
export function useTodayState({ saju, today, glossary, diaries }: AccountServices) {
  const { reporter } = useAppServices();
  const date = useToday();
  const source = today.sourceOf(date);
  const written = useQuery(diariesOnOptions(diaries, date, reporter));
  // 일기를 쓰고 돌아온 뒤에 질문 카드의 도장이 찍힙니다.
  const shownDiaries = useShownValue(date, written.data);
  const requests = {
    daily: useQuery(saju.optionsOf(source)),
    names: useQuery(glossaryOptions(glossary, useLanguage())),
    diaries: { ...written, data: shownDiaries },
  };

  /** 실패한 쪽만 다시 받습니다. */
  const retry = () =>
    Promise.all([
      failedWithoutValue(requests.names) && requests.names.refetch(),
      requests.daily.error && saju.reload(source),
    ]);
  return { date, state: todayStateOf(date, requests), requests, retry };
}
