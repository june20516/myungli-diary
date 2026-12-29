import { queryOptions } from '@tanstack/react-query';

import { type ApiClient, dataOf } from '@/core/api/client';
import type { AppLanguage } from '@/core/l10n/messages';

/** 이용약관과 개인정보 처리방침의 주소(D80). 진입 계산이 앱 설정을 받아 두지 않았을 때만 부릅니다. */
export const legalLinksOptions = (api: ApiClient) =>
  queryOptions({
    queryKey: ['legal-links'],
    queryFn: async () => (await dataOf(api.GET('/v1/app-config'))).legal,
  });

/** 문서 주소에 화면 언어를 `lang`으로 붙입니다(D80). 주소에 있던 query는 그대로 둡니다. */
export function legalDocumentUrl(address: string, language: AppLanguage): string {
  const url = new URL(address);
  url.searchParams.set('lang', language);
  return url.toString();
}
