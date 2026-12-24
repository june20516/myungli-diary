import { createStore } from 'zustand/vanilla';

import type { ProfileRepository } from '../data/profile-repository';
import { applyEdits, type BirthEdits, type BirthOnScreen } from '../model/birth-edits';

import { type AppError, appErrorOf } from '@/core/api/app-error';
import { type CrashReporter, guardUnexpected } from '@/core/platform/crash-reporter';

export type ProfileEditor = ReturnType<typeof createProfileEditor>;

export interface ProfileEditorState {
  /** 바꿨지만 아직 저장하지 않은 출생 정보. */
  readonly edits: BirthEdits;
  /** 저장하는 중인 호칭. */
  readonly savingHonorific: string | null;
  readonly isSavingBirth: boolean;
  /** 출생 정보를 저장하지 못한 까닭. 값을 또 바꾸거나 다시 저장하면 없어집니다. */
  readonly error: AppError | null;
}

/**
 * 정보 수정(A62). 화면을 열 때마다 하나씩 만듭니다.
 *
 * 호칭은 바로 저장하고, 사주를 다시 계산하게 하는 출생 정보는 들고 있다가 확인을 받은 뒤 한 번에 저장합니다.
 */
export function createProfileEditor(
  profile: Pick<ProfileRepository, 'update' | 'changeBirth'>,
  reporter: CrashReporter,
  initial: BirthEdits = {},
) {
  const store = createStore<ProfileEditorState>(() => ({
    edits: initial,
    savingHonorific: null,
    isSavingBirth: false,
    error: null,
  }));

  return {
    store,

    edit(change: BirthEdits): void {
      store.setState(({ edits }) => ({ edits: { ...edits, ...change }, error: null }));
    },

    /** 실패하면 던집니다. 저장하는 중이면 무시합니다. */
    async saveHonorific(honorific: string): Promise<void> {
      if (store.getState().savingHonorific !== null) return;
      store.setState({ savingHonorific: honorific });
      try {
        await guardUnexpected(reporter, () => profile.update({ honorific }));
      } finally {
        store.setState({ savingHonorific: null });
      }
    },

    /** 저장했으면 true. 실패하면 까닭을 `error`에 두고 바꾼 값은 그대로 둡니다. 저장하는 중이면 무시합니다. */
    async saveBirth(saved: BirthOnScreen): Promise<boolean> {
      const { isSavingBirth, edits } = store.getState();
      if (isSavingBirth) return false;
      store.setState({ isSavingBirth: true, error: null });
      try {
        await guardUnexpected(reporter, () => profile.changeBirth(applyEdits(saved, edits).birth));
        store.setState({ edits: {} });
        return true;
      } catch (error) {
        store.setState({ error: appErrorOf(error) });
        return false;
      } finally {
        store.setState({ isSavingBirth: false });
      }
    },
  };
}
