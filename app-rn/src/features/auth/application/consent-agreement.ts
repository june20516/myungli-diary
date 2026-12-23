import type { AuthRepository } from '../data/auth-repository';

import { type AppError, ProblemError } from '@/core/api/app-error';
import type { components } from '@/core/api/gen/schema';
import type { OnboardingCompleter } from '@/features/onboarding/application/onboarding-completer';

type Schemas = components['schemas'];

/** 그사이 문서의 버전이 바뀌어 새 문서를 다시 확인해야 하는지. */
export const isConsentVersionMismatch = (error: unknown): boolean =>
  error instanceof ProblemError && error.code === 'consent.version_mismatch';

export type AgreeToConsents = ReturnType<typeof createConsentAgreement>;

/**
 * 필수 문서에 동의하고 진입을 다시 계산합니다(D50).
 *
 * 프로필이 없는 계정이 온보딩 입력을 다 받아 두었으면 진입 계산보다 먼저 프로필로 저장합니다. 나중에 하면
 * `profileRequired`가 되어 온보딩 첫 단계가 잠깐 열립니다.
 */
export function createConsentAgreement(options: {
  auth: Pick<AuthRepository, 'agree'>;
  completer: Pick<OnboardingCompleter, 'completeIfReady'>;
  refreshEntry: () => Promise<AppError | null>;
  currentMe: () => Schemas['Me'] | null;
}) {
  const { auth, completer, refreshEntry, currentMe } = options;

  /** 동의나 그 뒤의 진입 계산이 실패하면 던집니다. 다시 부르면 동의부터 다시 합니다. */
  return async (documents: Schemas['ConsentDocument'][]): Promise<void> => {
    // 약관이 바뀌어 다시 동의하는 회원의 프로필을 덮어쓰지 않게, 동의하기 전의 내 정보로 정합니다.
    const needsProfile = currentMe()?.hasProfile === false;
    try {
      await auth.agree(documents);
    } catch (error) {
      if (isConsentVersionMismatch(error)) await refreshEntry();
      throw error;
    }
    if (needsProfile && (await completer.completeIfReady())) return;
    const entryError = await refreshEntry();
    if (entryError) throw entryError;
  };
}
