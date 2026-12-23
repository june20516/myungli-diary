import { type QueryClient, queryOptions } from '@tanstack/react-query';

import type { ProfileRepository } from '../data/profile-repository';

import type { components } from '@/core/api/gen/schema';

type Profile = components['schemas']['Profile'];

const COPY_KEY = ['profile-copy'] as const;
const PROFILE_KEY = ['profile'] as const;

/** 기기에 둔 프로필 사본. 저장한 적이 없으면 null입니다. 시간대와 언어처럼 앱 전체가 따르는 값에 씁니다. */
export const profileCopyOptions = (repository: Pick<ProfileRepository, 'copy'>) =>
  queryOptions({ queryKey: COPY_KEY, queryFn: () => repository.copy(), gcTime: Infinity });

/** 화면에 보일 프로필. 사본이 없으면(새 기기, 재설치) server에서 받습니다(A18, #312). */
export const profileOptions = (repository: Pick<ProfileRepository, 'copy' | 'fetch'>) =>
  queryOptions({
    queryKey: PROFILE_KEY,
    queryFn: async () => (await repository.copy()) ?? (await repository.fetch()),
  });

/** 저장한 응답을 보고 있는 화면에 바로 보입니다. 저장소의 `onCopyChanged`에서 부릅니다. */
export function showSavedProfile(client: QueryClient, profile: Profile): void {
  client.setQueryData(COPY_KEY, profile);
  if (client.getQueryState(PROFILE_KEY)) client.setQueryData(PROFILE_KEY, profile);
}
