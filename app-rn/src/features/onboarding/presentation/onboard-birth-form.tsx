import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { lunarBirthCheckOptions } from '../application/onboarding-queries';
import type { BirthChecksRepository, BirthDate } from '../data/birth-checks-repository';

import { type StepProps, useStepFrame } from './step-form';

import { appErrorOf } from '@/core/api/app-error';
import { partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { useDebounced } from '@/core/use-debounced';
import { useSubmit } from '@/design/components/feedback/use-submit';
import {
  type BirthDate as PickedDate,
  BirthDatePicker,
  isSupportedBirthDate,
  type SolarConfirm,
} from '@/design/components/input/date-picker';
import { InputStep, StepNote } from '@/design/components/input/input-step';
import { space } from '@/design/tokens/gen/tokens';

/** 음력 휠이 멈춘 뒤 양력 날짜를 묻기까지 기다리는 시간(ms). */
export const LUNAR_CHECK_DELAY = 350;

const DEFAULT_DATE: PickedDate = {
  calendar: 'solar',
  year: 1990,
  month: 3,
  day: 15,
  isLeapMonth: false,
};

/** 둘째 단계: 양력이나 음력 생일(D18, D41). 음력이면 양력으로 며칠인지 확인해 보입니다(V31). */
export function OnboardBirthForm({
  initial,
  stepCount,
  onSubmit,
  checks,
  isKoreaRegion,
}: StepProps<BirthDate> & {
  checks: BirthChecksRepository;
  isKoreaRegion: boolean;
}) {
  const messages = useMessages();
  const [picked, setPicked] = useState(initial ? pickedDateOf(initial) : DEFAULT_DATE);
  const { confirm, leapMonthOf } = useLunarCheck(picked, checks);
  const { progress, actionLabel } = useStepFrame(2, stepCount);
  const { isSubmitting, submit } = useSubmit();

  return (
    <InputStep
      screenId="onboard-birth"
      progress={progress}
      question={messages.onboardBirthQuestionHead}
      // 한국 밖에서는 출생지를 묻으므로 한국 출생 기준이라고 하지 않습니다(D29).
      help={isKoreaRegion ? messages.onboardBirthBasisNote : undefined}
      helpSlotId="onboard-birth.basis.note"
      error={isSupportedBirthDate(picked) ? undefined : messages.onboardBirthErrorRange}
      errorSlotId="onboard-birth.error.range"
      action={{
        label: actionLabel,
        onPress: () => void submit(() => onSubmit(birthDateOf(picked))),
        isLoading: isSubmitting,
      }}
    >
      <BirthDatePicker
        value={picked}
        onChange={(date) => {
          // 해를 바꿔 윤달의 자리가 달라졌으면 평달로 봅니다.
          const isLeapMonth = date.isLeapMonth && leapMonthOf(date.year) === date.month;
          setPicked({ ...date, isLeapMonth });
        }}
        leapMonth={leapMonthOf(picked.year)}
        solarConfirm={confirm}
      />
      <View style={{ marginTop: space.s12 }}>
        <StepNote text={messages.onboardBirthCalendarHint} slotId="onboard-birth.calendar.hint" />
      </View>
    </InputStep>
  );
}

const pickedDateOf = ({ calendar, date, isLeapMonth }: BirthDate): PickedDate => ({
  calendar,
  ...date,
  isLeapMonth: calendar === 'lunar' && isLeapMonth,
});

const birthDateOf = ({ calendar, year, month, day, isLeapMonth }: PickedDate): BirthDate => ({
  calendar,
  date: { year, month, day },
  isLeapMonth: calendar === 'lunar' && isLeapMonth,
});

/** 음력 날짜의 양력 확인 줄과, 확인하면서 알게 된 해마다의 윤달. */
function useLunarCheck(
  picked: PickedDate,
  checks: BirthChecksRepository,
): { confirm: SolarConfirm | undefined; leapMonthOf: (year: number) => number | undefined } {
  const messages = useMessages();
  const language = useLanguage();
  const asked = useDebounced(picked, LUNAR_CHECK_DELAY);
  const { date, isLeapMonth } = birthDateOf(asked);
  const { data, error } = useQuery({
    ...lunarBirthCheckOptions(checks, date, isLeapMonth),
    enabled: asked.calendar === 'lunar',
  });

  // 휠을 넘길 때마다 윤달 칸이 빠졌다 끼워지지 않게 기억합니다.
  const [leapMonths, setLeapMonths] = useState<Readonly<Record<number, number>>>({});
  if (data?.monthHasLeap && leapMonths[asked.year] !== asked.month) {
    setLeapMonths({ ...leapMonths, [asked.year]: asked.month });
  }

  function confirmLine(): SolarConfirm | undefined {
    if (picked.calendar === 'solar') return undefined;
    if (!isSameDate(asked, picked)) return { isLoading: true };
    if (error) return { text: errorMessage(messages, appErrorOf(error)) };
    if (!data) return { isLoading: true };
    if ('dayError' in data) return { text: errorMessage(messages, data.dayError) };
    const solar = formatDate(language, 'yMMMMd', partsOfDate(data.solarDate));
    return { text: messages.datePickerSolarConfirm({ date: solar }) };
  }
  return { confirm: confirmLine(), leapMonthOf: (year) => leapMonths[year] };
}

const isSameDate = (a: PickedDate, b: PickedDate): boolean =>
  a.calendar === b.calendar &&
  a.year === b.year &&
  a.month === b.month &&
  a.day === b.day &&
  a.isLeapMonth === b.isLeapMonth;
