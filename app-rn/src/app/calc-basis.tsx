import { useQuery } from '@tanstack/react-query';

import { useMessages } from '@/core/l10n/messages-context';
import { InnerPage } from '@/design/components/frame/inner-page';
import {
  basisInputOfDraft,
  basisInputOfProfile,
  timeBasisOptions,
} from '@/features/calc-basis/application/calc-basis-query';
import { CalcBasisBody } from '@/features/calc-basis/presentation/calc-basis-body';
import { useOnboardingDraft } from '@/features/onboarding/application/use-onboarding-draft';
import { useAppServices } from '@/shell/app-services-context';
import { useAppLocale, useProfileCopy } from '@/shell/use-app-locale';

export default function CalcBasisRoute() {
  const { calcBasisBarTitle } = useMessages();
  const { timeBasis, isLoading } = useTimeBasis();
  return (
    <InnerPage screenId="calc-basis" title={calcBasisBarTitle}>
      <CalcBasisBody timeBasis={timeBasis} isLoading={isLoading} />
    </InnerPage>
  );
}

/** 경도 보정 기준. 입력은 프로필 사본이고, 없으면(로그인 전) 온보딩 입력입니다. */
function useTimeBasis() {
  const { onboarding } = useAppServices();
  const { isKoreaRegion } = useAppLocale();
  const { data: profile, isLoading: isReadingProfile } = useProfileCopy();
  const { draft, isLoading: isReadingDraft } = useOnboardingDraft(onboarding.input);

  const isReading = isReadingProfile || (!profile && isReadingDraft);
  const draftInput = draft && basisInputOfDraft(draft, isKoreaRegion);
  const input = profile ? basisInputOfProfile(profile) : draftInput;
  const { data, isLoading } = useQuery(
    timeBasisOptions(
      (date, isLeapMonth) => onboarding.checks.lunarToSolar(date, isLeapMonth),
      isReading ? null : input,
    ),
  );
  return { timeBasis: data, isLoading: isReading || isLoading };
}
