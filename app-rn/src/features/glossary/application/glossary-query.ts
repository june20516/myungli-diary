import { queryOptions } from '@tanstack/react-query';

import type { GlossaryRepository } from '../data/glossary-repository';

import type { AppLanguage } from '@/core/l10n/messages';

/** 이름 사전. 언어는 프로필 사본의 언어이고, 사본이 없으면 앱 언어입니다. 한 번 받으면 앱을 끌 때까지 씁니다. */
export const glossaryOptions = (repository: GlossaryRepository, language: AppLanguage) =>
  queryOptions({
    queryKey: ['glossary', language],
    queryFn: () => repository.load(language),
    gcTime: Infinity,
  });
