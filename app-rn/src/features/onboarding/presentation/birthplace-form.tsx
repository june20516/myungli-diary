import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import type { CityRepository } from '../data/city-repository';

import { type StepProps, useStepFrame } from './step-form';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { type City, type CityResults, CitySearch } from '@/design/components/input/city-search';
import { InputStep, StepNote } from '@/design/components/input/input-step';
import { PageLink } from '@/design/components/sentence/depth-link';

/** 글자 입력이 멈춘 뒤 검색하기까지 기다리는 시간(ms). */
export const SEARCH_DELAY = 300;

/**
 * 한국 밖 기기의 마지막 단계: 태어난 도시(D29). 도시를 고르면 바로 다음으로 가므로 아래 버튼이 없습니다.
 */
export function BirthplaceForm({
  stepCount,
  onSubmit,
  cities,
  onOpenCalcBasis,
}: Omit<StepProps<City>, 'initial'> & {
  cities: CityRepository;
  onOpenCalcBasis: () => void;
}) {
  const messages = useMessages();
  const { progress } = useStepFrame(5, stepCount);
  const { results, changeQuery, retry } = useCitySearch(cities);
  const [saving, setSaving] = useState<City | null>(null);
  const [saveError, setSaveError] = useState<AppError | null>(null);
  const { isSubmitting, submit } = useSubmit(setSaveError);

  return (
    <InputStep
      screenId="birthplace"
      progress={progress}
      question={messages.birthplaceQuestionHead}
      preface={
        <>
          <StepNote text={messages.birthplaceStandardNote} slotId="birthplace.standard.note" />
          <PageLink
            testID="birthplace.standard.link"
            label={messages.birthplaceStandardLink}
            onPress={() => {
              if (!isSubmitting) onOpenCalcBasis();
            }}
          />
        </>
      }
      help={messages.birthplaceWhyBody}
      helpSlotId="birthplace.why.body"
      error={saveError ? errorMessage(messages, saveError) : undefined}
    >
      <CitySearch
        label={messages.birthplaceSearchLabel}
        placeholder={messages.birthplaceSearchHint}
        slotIds={{ field: 'birthplace.search.hint', empty: 'birthplace.empty.body' }}
        onChangeQuery={(query) => {
          setSaveError(null);
          changeQuery(query);
        }}
        results={results}
        onSelect={(city) => {
          setSaving(city);
          setSaveError(null);
          void submit(() => onSubmit(city));
        }}
        savingCityId={isSubmitting ? saving?.id : undefined}
        emptyBody={messages.birthplaceEmptyBody}
        onRetry={retry}
      />
    </InputStep>
  );
}

function useCitySearch(cities: CityRepository): {
  /** 검색어가 비었으면 undefined입니다. */
  results: CityResults | undefined;
  changeQuery: (text: string) => void;
  retry: () => void;
} {
  const language = useLanguage();
  // 검색어를 지울 때마다 새 회차입니다. 같은 회차에서만 앞의 결과를 남깁니다.
  const [search, setSearch] = useState({ round: 0, query: '' });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['cities', language, search] as const,
    queryFn: () => cities.search(search.query, language),
    enabled: search.query !== '',
    placeholderData: (previous, query) =>
      query?.queryKey[2].round === search.round ? previous : undefined,
  });

  return {
    results:
      search.query === ''
        ? undefined
        : { cities: data, error: error && appErrorOf(error), isFetching },
    changeQuery(text) {
      clearTimeout(timer.current);
      const query = text.trim();
      if (query === '') {
        setSearch(({ round }) => ({ round: round + 1, query }));
        return;
      }
      timer.current = setTimeout(() => {
        setSearch(({ round }) => ({ round, query }));
      }, SEARCH_DELAY);
    },
    retry: () => void refetch(),
  };
}
