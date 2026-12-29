import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { AppError } from '@/core/api/app-error';
import type { TimeParts } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { FailureNotice } from '@/design/components/feedback/failure-notice';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InputStep } from '@/design/components/input/input-step';
import { TimePicker } from '@/design/components/input/time-picker';
import { space } from '@/design/tokens/gen/tokens';

const DEFAULT_TIME: TimeParts = { hour: 8, minute: 0 };

/** 아침 운세 알림의 시각과 권한을 묻습니다(D18 ⑨). 건너뛰어도 같은 곳으로 갑니다. */
export function NotifyAskForm({
  onAllow,
  onSkip,
}: {
  onAllow: (time: TimeParts) => Promise<void>;
  onSkip: () => Promise<void>;
}) {
  const messages = useMessages();
  const [time, setTime] = useState(DEFAULT_TIME);
  const [failure, setFailure] = useState<AppError | null>(null);
  const { isSubmitting, submit } = useSubmit(setFailure);
  const failureText = failure && errorMessage(messages, failure);

  const run = (action: () => Promise<void>) => {
    if (isSubmitting) return;
    setFailure(null);
    void submit(action);
  };
  return (
    <InputStep
      screenId="notify-ask"
      question={messages.notifyAskQuestionHead}
      help={messages.notifyAskWhyBody}
      helpSlotId="notify-ask.why.body"
      action={{
        label: messages.notifyAskCtaAllow,
        slotId: 'notify-ask.cta.allow',
        onPress: () => {
          run(() => onAllow(time));
        },
        isLoading: isSubmitting,
      }}
      secondaryAction={{
        label: messages.notifyAskCtaSkip,
        slotId: 'notify-ask.cta.skip',
        onPress: isSubmitting
          ? undefined
          : () => {
              run(onSkip);
            },
      }}
    >
      <View>
        <TimePicker value={time} onChange={setTime} />
        {failureText !== null && (
          <FailureNotice testID="notify-ask.error" text={failureText} style={styles.failure} />
        )}
      </View>
    </InputStep>
  );
}

const styles = StyleSheet.create({ failure: { marginTop: space.s16 } });
