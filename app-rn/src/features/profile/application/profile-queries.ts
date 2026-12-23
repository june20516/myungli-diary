import { type QueryClient, queryOptions, skipToken } from '@tanstack/react-query';

import type { ProfileRepository } from '../data/profile-repository';

import type { components } from '@/core/api/gen/schema';

type Profile = components['schemas']['Profile'];

const COPY_KEY = ['profile-copy'] as const;
const PROFILE_KEY = ['profile'] as const;

/**
 * 기기에 둔 프로필 사본. 저장한 적이 없으면 null입니다. 시간대와 언어처럼 앱 전체가 따르는 값에 씁니다.
 * 로그아웃 상태면 저장소로 null을 주고, 읽지 않습니다.
 */
export const profileCopyOptions = (repository: Pick<ProfileRepository, 'copy'> | null) =>
  queryOptions({
    queryKey: COPY_KEY,
    queryFn: repository ? () => repository.copy() : skipToken,
    gcTime: Infinity,
  });

/** 화면에 보일 프로필. 사본이 없으면(새 기기, 재설치) server에서 받습니다(A18, #312). */
export const profileOptions = (repository: Pick<ProfileRepository, 'copy' | 'fetch'>) =>
  queryOptions({
    queryKey: PROFILE_KEY,
    queryFn: async () => (await repository.copy()) ?? (await repository.fetch()),
  });

/** 저장한 응답을 이미 읽은 화면에 바로 보입니다. 저장소의 `onCopyChanged`에서 부릅니다. */
export function showSavedProfile(client: QueryClient, profile: Profile): void {
  for (const key of [COPY_KEY, PROFILE_KEY]) {
    if (client.getQueryState(key)) client.setQueryData(key, profile);
  }
}
