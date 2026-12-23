import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { writeCacheOrReport } from '@/core/storage/cache-first';
import type { CacheStore } from '@/core/storage/cache-store';
import { sajuFingerprint } from '@/core/storage/saju-fingerprint';

type Schemas = components['schemas'];
type Profile = Schemas['Profile'];
type ProfileResponse = Schemas['ProfileResponse'];

const PROFILE_CACHE_KEY = 'profile';

export type ProfileRepository = ReturnType<typeof createProfileRepository>;

/** 프로필을 저장하고, 응답을 이 계정의 사본으로 둡니다(A18). */
export function createProfileRepository(options: {
  api: ApiClient;
  cache: CacheStore;
  reporter: CrashReporter;
  /** 사본을 새로 썼을 때 부릅니다. */
  onCopyChanged?: (profile: Profile) => void;
}) {
  const { api, cache, reporter, onCopyChanged } = options;

  async function keep(profile: Profile): Promise<void> {
    await cache.write('profile', PROFILE_CACHE_KEY, JSON.stringify(profile), {
      access: 'unlocked',
    });
    onCopyChanged?.(profile);
  }

  async function save(request: Promise<{ data?: ProfileResponse }>): Promise<ProfileResponse> {
    const response = await dataOf(request);
    await keep(response.profile);
    return response;
  }

  /** 사본. 저장한 적이 없으면 null이고, 읽지 못하면 던집니다. */
  async function copy(): Promise<Profile | null> {
    const json = await cache.read('profile', PROFILE_CACHE_KEY);
    return json === null ? null : (JSON.parse(json) as Profile);
  }

  const update = (patch: Schemas['ProfilePatch']): Promise<ProfileResponse> =>
    save(api.PATCH('/v1/me/profile', { body: patch }));

  return {
    copy,
    update,

    create: (input: Schemas['ProfileInput']): Promise<ProfileResponse> =>
      save(api.PUT('/v1/me/profile', { body: input })),

    /**
     * 출생 정보를 바꾸고, 바뀌기 전 사주로 만든 캐시를 지웁니다(A62).
     * 새 사주의 캐시 키는 옛것과 겹치지 않으므로, 지우지 못해도 저장 실패로 알리지 않습니다.
     */
    async changeBirth(birth: Schemas['Birth']): Promise<ProfileResponse> {
      const previous = await copy();
      const response = await update({ birth });
      if (previous) {
        const before = await sajuFingerprint(previous);
        if (before !== (await sajuFingerprint(response.profile))) {
          await writeCacheOrReport(() => cache.dropFingerprint(before), reporter);
        }
      }
      return response;
    },

    /** server의 프로필을 받아 사본으로 둡니다. 새 기기나 재설치처럼 사본이 없을 때 씁니다(#312). */
    async fetch(): Promise<Profile> {
      const profile = await dataOf(api.GET('/v1/me/profile'));
      await keep(profile);
      return profile;
    },
  };
}
