import type { ProfileRepository } from '../data/profile-repository';
import type { BirthEdits } from '../model/birth-edits';

import { createProfileEditor, type ProfileEditor } from './profile-editor';

import type { CrashReporter } from '@/core/platform/crash-reporter';

/** 지금 하는 정보 수정. 화면을 열기 전에 `start`로 새로 시작하고, 화면은 `current`를 씁니다. */
export function createProfileEditing(
  profile: Pick<ProfileRepository, 'update' | 'changeBirth'>,
  reporter: CrashReporter,
) {
  let editor = createProfileEditor(profile, reporter);
  return {
    /** `initial`은 화면을 열 때 이미 바꾼 것으로 둘 값입니다(설정에서 고른 출생지). */
    start(initial?: BirthEdits): void {
      editor = createProfileEditor(profile, reporter, initial);
    },
    current: (): ProfileEditor => editor,
  };
}
