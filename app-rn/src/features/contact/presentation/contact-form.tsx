import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { inquiryLimits, isBlank, isInquiryEmail, SUPPORT_EMAIL } from '../model/inquiry';

import { type AppError, OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import type { Messages } from '@/core/l10n/messages';
import { useMessages } from '@/core/l10n/messages-context';
import { errorMessage } from '@/core/l10n/problem-messages';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { useToast } from '@/design/components/feedback/toast';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { ActionsPage } from '@/design/components/frame/actions-page';
import { TextField } from '@/design/components/input/text-field';
import { AppText, TextSpan } from '@/design/text/app-text';
import type { TextInputHandle } from '@/design/text/app-text-input';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 문의(`contact`, V55). 실패해도 쓴 글은 그대로입니다. */
export function ContactForm({
  onSend,
}: {
  onSend: (inquiry: { message: string; email: string }) => Promise<void>;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const showToast = useToast();
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [hasEmailError, setHasEmailError] = useState(false);
  const emailField = useRef<TextInputHandle>(null);
  const { isSubmitting, submit } = useSubmit((error) => {
    if (isEmailRejected(error)) showEmailError();
    else showToast(failureMessage(messages, error));
  });

  function showEmailError(): void {
    setHasEmailError(true);
    emailField.current?.focus();
  }

  function send(): void {
    if (isInquiryEmail(email)) void submit(() => onSend({ message, email }));
    else showEmailError();
  }

  return (
    <ActionsPage
      contentStyle={styles.content}
      actionsGap={0}
      actions={
        <PrimaryButton
          testID="contact.send.cta"
          label={messages.contactSendCta}
          loading={isSubmitting}
          onPress={isBlank(message) || isBlank(email) ? undefined : send}
        />
      }
    >
      <AppText type="bodyUi" color={colors.textSecondary} testID="contact.intro.body">
        {messages.contactIntroBody}
      </AppText>
      <View style={styles.message}>
        <TextField
          slotId="contact.message.field"
          label={messages.contactMessageFieldLabel}
          showsLabel
          placeholder={messages.contactMessageFieldHint}
          value={message}
          onChangeText={setMessage}
          maxLength={inquiryLimits.message}
          minLines={4}
          maxLines={6}
          isDisabled={isSubmitting}
        />
      </View>
      <View style={styles.email}>
        <TextField
          ref={emailField}
          slotId="contact.email.field"
          label={messages.contactEmailFieldLabel}
          showsLabel
          placeholder={messages.contactEmailFieldHint}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setHasEmailError(false);
          }}
          maxLength={inquiryLimits.email}
          isEmail
          errorText={hasEmailError ? messages.contactEmailInvalid : undefined}
          isDisabled={isSubmitting}
        />
      </View>
      <AppText
        type="captionLg"
        color={colors.textSecondary}
        testID="contact.attached.notice"
        style={styles.attached}
      >
        {messages.contactAttachedNotice}
      </AppText>
      <AddressNote />
    </ActionsPage>
  );
}

/** 직접 메일을 보낼 주소. 링크가 아니고, 길게 눌러 복사할 수 있습니다(D102 ④). */
function AddressNote() {
  const { contactAddressNote } = useMessages();
  const { colors } = useTheme();
  const note = contactAddressNote({ email: SUPPORT_EMAIL });
  const [before = '', after = ''] = note.split(SUPPORT_EMAIL);
  return (
    <AppText
      type="captionLg"
      color={colors.textSecondary}
      selectable
      testID="contact.address.note"
      style={styles.address}
    >
      {before}
      <TextSpan color={colors.textPrimary}>{SUPPORT_EMAIL}</TextSpan>
      {after}
    </AppText>
  );
}

const isEmailRejected = (error: AppError): boolean =>
  error instanceof ProblemError &&
  error.fieldErrors.some(({ pointer }) => pointer === '/replyEmail');

/** 연결 오류는 공통 문구이고, 나머지(너무 자주 보냄, 발송 불가 포함)는 문의의 문구입니다(V55). */
const failureMessage = (messages: Messages, error: AppError): string =>
  error instanceof OfflineError || error instanceof TimeoutError
    ? errorMessage(messages, error)
    : messages.contactSendFailed;

const styles = StyleSheet.create({
  content: { paddingTop: space.s12 },
  message: { marginTop: space.s24 },
  email: { marginTop: space.s20 },
  attached: { marginTop: space.s24 },
  address: { marginTop: space.s12 },
});
