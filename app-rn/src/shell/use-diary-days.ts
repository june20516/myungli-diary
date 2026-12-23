import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';
import { useDepthSheets } from './use-depth-sheets';
import { useOpenScreen } from './use-open-screen';

import type { components } from '@/core/api/gen/schema';
import { diaryPathOf } from '@/core/ia/dated-path';
import { useLanguage } from '@/core/l10n/messages-context';
import type { DiaryDayContext } from '@/features/diary/presentation/diary-days';
import { glossaryOptions } from '@/features/glossary/application/glossary-query';
import { tagGapsOf } from '@/features/glossary/application/tag-content';

/** 일기 줄이 쓰는 이름 사전과, 줄에서 여는 화면과 시트. */
export function useDiaryDays(account: AccountServices): DiaryDayContext {
  const { explain } = useDepthSheets(account);
  const openScreen = useOpenScreen();
  return {
    names: useGlossary(account),
    calendar: account.calendar,
    explain,
    onOpen: (id) => {
      openScreen('diary-view', diaryPathOf('diary-view', id));
    },
  };
}

export const useGlossary = ({ glossary }: AccountServices) =>
  useQuery(glossaryOptions(glossary, useLanguage())).data;

/** 이름이나 한자를 몰라 그리지 못한 태그를 보고합니다. */
export function useReportTagGaps(
  tags: readonly components['schemas']['Tag'][],
  names: DiaryDayContext['names'],
): void {
  const { reportDictionaryGaps } = useAppServices();
  useEffect(() => {
    if (names) reportDictionaryGaps(tagGapsOf(tags, names));
  }, [tags, names, reportDictionaryGaps]);
}
