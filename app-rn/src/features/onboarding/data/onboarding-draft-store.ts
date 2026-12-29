import { type OnboardingDraft, parseDraft, serializeDraft } from '../model/onboarding-draft';

import type { Database } from '@/core/storage/app-database';

export type OnboardingDraftStore = ReturnType<typeof createOnboardingDraftStore>;

/** 온보딩 입력의 저장. 로그인 전에 쓰므로 계정 없이 한 행이고, 로그아웃 정리가 지웁니다. */
export const createOnboardingDraftStore = (database: Database) => ({
  /** 없거나 깨졌으면 null입니다. */
  async read(): Promise<OnboardingDraft | null> {
    const row = await database.getFirstAsync<{ json: string }>(
      'SELECT json FROM onboarding_inputs',
    );
    return row && parseDraft(row.json);
  },

  async write(draft: OnboardingDraft): Promise<void> {
    await database.runAsync(
      'INSERT OR REPLACE INTO onboarding_inputs (id, json, updated_at) VALUES (1, ?, ?)',
      serializeDraft(draft),
      Math.floor(Date.now() / 1000),
    );
  },

  async clear(): Promise<void> {
    await database.runAsync('DELETE FROM onboarding_inputs');
  },
});
