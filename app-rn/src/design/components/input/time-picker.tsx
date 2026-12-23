import { StyleSheet, View } from 'react-native';

import { TargetBlur } from '../../../../modules/target-blur';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SeepPresence } from '../feedback/seep-presence';
import { useLastDefined } from '../feedback/use-last-defined';

import { InlineCheck } from './check-row';
import { Wheel, WheelGroup } from './wheel';

import type { SlotId } from '@/core/ia/ia';
import type { TimeParts } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';

/** 시간 고르기의 값(`time-picker`): 알림과 일정의 분 간격, "모름"일 때 휠의 투명도와 흐림. */
export const timePicker = {
  minuteStep: 5,
  unknown: { opacity: 0.35, blur: 1.5 },
} as const;

/** 알림과 일정의 시간 고르기(`time-picker`의 `notify`). 분은 5분 단위이고, `value`의 분도 5의 배수입니다. */
export const TimePicker = (props: { value: TimeParts; onChange: (value: TimeParts) => void }) => (
  <TimeWheels {...props} minuteStep={timePicker.minuteStep} />
);

/**
 * 태어난 시간 고르기(`time-picker`의 `birth`). 분은 1분 단위이고, 적힌 시각을 그대로 받습니다.
 *
 * "모름"을 켜면 휠이 흐려지며 멈추고 안내가 나타납니다.
 */
export function BirthTimePicker({
  value,
  onChange,
  isUnknown,
  onChangeUnknown,
  unknownNotice,
  hourName,
  slotIds = {},
}: {
  value: TimeParts;
  onChange: (value: TimeParts) => void;
  isUnknown: boolean;
  onChangeUnknown: (isUnknown: boolean) => void;
  /** "모름"일 때 보일 안내. */
  unknownNotice: string;
  /** 시진 확인 줄. 한국 밖이거나 받지 못했으면 주지 않고, 자리도 비우지 않습니다(D58). */
  hourName?: string | undefined;
  slotIds?: { unknown?: SlotId; unknownNotice?: SlotId; hourName?: SlotId };
}) {
  const { timeUnknownLabel } = useMessages();
  const shownHourName = useLastDefined(hourName);
  return (
    <View>
      <TargetBlur
        testID="time-picker-wheels"
        sigma={isUnknown ? timePicker.unknown.blur : 0}
        style={{ opacity: isUnknown ? timePicker.unknown.opacity : 1 }}
      >
        <TimeWheels value={value} onChange={onChange} isEnabled={!isUnknown} />
      </TargetBlur>
      <InlineCheck
        slotId={slotIds.unknown}
        label={timeUnknownLabel}
        isChecked={isUnknown}
        onChange={onChangeUnknown}
      />
      <Note present={isUnknown} text={unknownNotice} slotId={slotIds.unknownNotice} />
      {/* 값이 바뀌면 글만 바뀝니다. 다시 스미면 휠을 돌리는 동안 깜빡입니다(F-030). */}
      <Note
        present={!isUnknown && hourName !== undefined}
        text={shownHourName ?? ''}
        slotId={slotIds.hourName}
      />
    </View>
  );
}

function Note({
  present,
  text,
  slotId,
}: {
  present: boolean;
  text: string;
  slotId: SlotId | undefined;
}) {
  const { colors } = useTheme();
  return (
    <SeepPresence present={present} style={styles.note}>
      <AppText testID={slotId} type="captionLg" color={colors.textSecondary}>
        {text}
      </AppText>
    </SeepPresence>
  );
}

/** 오전과 오후, 시, 분 휠. 시의 칸은 12, 1, 2, … 11 순서입니다. */
function TimeWheels({
  value: { hour, minute },
  onChange,
  minuteStep = 1,
  isEnabled = true,
}: {
  value: TimeParts;
  onChange: (value: TimeParts) => void;
  minuteStep?: number;
  isEnabled?: boolean;
}) {
  const messages = useMessages();
  const halfDay = hour >= 12 ? 1 : 0;
  const hourIndex = hour % 12;
  return (
    <WheelGroup>
      <Wheel
        testID="time-picker-meridiem"
        count={2}
        index={halfDay}
        labelOf={(index) => (index === 0 ? messages.timePickerAm : messages.timePickerPm)}
        onChange={(index) => {
          onChange({ hour: index * 12 + hourIndex, minute });
        }}
        label={messages.timePickerMeridiemLabel}
        isEnabled={isEnabled}
      />
      <Wheel
        testID="time-picker-hour"
        count={12}
        index={hourIndex}
        labelOf={(index) => messages.timePickerHourItem({ hour: index === 0 ? 12 : index })}
        onChange={(index) => {
          onChange({ hour: halfDay * 12 + index, minute });
        }}
        label={messages.timePickerHourLabel}
        isEnabled={isEnabled}
      />
      <Wheel
        testID="time-picker-minute"
        count={60 / minuteStep}
        index={Math.round(minute / minuteStep)}
        labelOf={(index) =>
          messages.timePickerMinuteItem({ minute: String(index * minuteStep).padStart(2, '0') })
        }
        onChange={(index) => {
          onChange({ hour, minute: index * minuteStep });
        }}
        label={messages.timePickerMinuteLabel}
        isEnabled={isEnabled}
      />
    </WheelGroup>
  );
}

const styles = StyleSheet.create({ note: { marginTop: space.s8 } });
