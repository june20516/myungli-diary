import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { birthHourOptions } from '../application/onboarding-queries';
import type { BirthChecksRepository, BirthDate } from '../data/birth-checks-repository';

import { type StepProps, useStepFrame } from './step-form';

import type { components } from '@/core/api/gen/schema';
import { clockText, type TimeParts } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';
import { branchName } from '@/core/l10n/saju-labels';
import { useDebounced } from '@/core/use-debounced';
import { useLastDefined } from '@/design/components/feedback/use-last-defined';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InputStep } from '@/design/components/input/input-step';
import { BirthTimePicker } from '@/design/components/input/time-picker';

type BirthTime = components['schemas']['BirthTime'];

/** 휠이 멈춘 뒤 시진을 묻기까지 기다리는 시간(ms). */
export const HOUR_CHECK_DELAY = 500;

const DEFAULT_TIME: TimeParts = { hour: 12, minute: 0 };

/** 셋째 단계: 태어난 시간. 모를 수 있습니다(D18). 한국 기기는 어느 시진인지 확인해 보입니다(D58). */
export function OnboardTimeForm({
  initial,
  stepCount,
  onSubmit,
  checks,
  birthDate,
  isKoreaRegion,
}: StepProps<BirthTime> & {
  checks: BirthChecksRepository;
  /** 시진을 물을 때 함께 보낼 생일. 모르면 묻지 않습니다. */
  birthDate: BirthDate | null;
  isKoreaRegion: boolean;
}) {
  const messages = useMessages();
  const [time, setTime] = useState(timePartsOf(initial) ?? DEFAULT_TIME);
  const [isUnknown, setIsUnknown] = useState(initial?.status === 'unknown');
  const { progress, actionLabel } = useStepFrame(3, stepCount);
  const { isSubmitting, submit } = useSubmit();

  const { data } = useQuery({
    ...birthHourOptions(checks, {
      birthDate,
      time: clockText(useDebounced(time, HOUR_CHECK_DELAY)),
      isKoreaRegion,
    }),
    ...(isUnknown && { enabled: false }),
  });
  // 휠을 돌리거나 새 값을 받지 못했을 때도 앞의 줄을 두어 깜빡이지 않게 합니다(F-030).
  const hour = useLastDefined(data);

  return (
    <InputStep
      screenId="onboard-time"
      progress={progress}
      question={messages.onboardTimeQuestionHead}
      action={{
        label: actionLabel,
        onPress: () => void submit(() => onSubmit(birthTimeOf(time, isUnknown))),
        isLoading: isSubmitting,
      }}
    >
      <BirthTimePicker
        value={time}
        onChange={setTime}
        isUnknown={isUnknown}
        onChangeUnknown={setIsUnknown}
        unknownNotice={messages.onboardTimeUnknownNote}
        hourName={
          hour &&
          messages.onboardTimeHourConfirm({
            branch: branchName(messages, hour.branch),
            start: hour.start,
            end: hour.end,
          })
        }
        slotIds={{
          unknownNotice: 'onboard-time.unknown.note',
          hourName: 'onboard-time.hour.confirm',
        }}
      />
    </InputStep>
  );
}

const birthTimeOf = (time: TimeParts, isUnknown: boolean): BirthTime =>
  isUnknown ? { status: 'unknown' } : { status: 'known', value: clockText(time) };

function timePartsOf(time: BirthTime | null): TimeParts | null {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec((time?.status === 'known' && time.value) || '');
  return match && { hour: Number(match[1]), minute: Number(match[2]) };
}
