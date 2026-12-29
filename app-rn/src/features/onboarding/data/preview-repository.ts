import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';

type Schemas = components['schemas'];

export type PreviewRepository = ReturnType<typeof createPreviewRepository>;

/** 로그인 전의 첫 풀이(D50). 설치마다 한 번만 받을 수 있고, 다시 받으면 403 `preview.used`입니다. */
export const createPreviewRepository = (options: {
  api: ApiClient;
  installationId: () => Promise<string>;
  currentTimezone: () => string;
}) => ({
  async create(birth: Schemas['Birth']): Promise<Schemas['Preview']> {
    const installationId = await options.installationId();
    const body = { installationId, currentTimezone: options.currentTimezone(), birth };
    return dataOf(options.api.POST('/v1/preview', { body }));
  },
});
