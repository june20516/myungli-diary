import { useQuery } from '@tanstack/react-query';
import { useStore } from 'zustand';

import { useAppServices } from './app-services-context';

import { legalLinksOptions } from '@/features/me/application/legal-links';

/** 법적 문서의 주소. 진입 계산이 받은 앱 설정이 있으면 그것을 쓰고 다시 받지 않습니다. */
export function useLegalLinks() {
  const { api, entry } = useAppServices();
  const known = useStore(entry.store, ({ snapshot }) => snapshot?.config?.legal);
  const { data, error, isFetching, refetch } = useQuery({
    ...legalLinksOptions(api),
    enabled: known === undefined,
  });
  return { links: { data: known ?? data, error, isFetching }, reload: refetch };
}
