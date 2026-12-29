import { StyleSheet } from 'react-native';

import { useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton } from '@/design/components/action/primary-button';
import { useDialogs } from '@/design/components/feedback/feedback-host';
import { OnboardingPageLayout } from '@/design/components/frame/page-layouts';
import { useSingleOpen } from '@/design/interaction/use-single-open';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 계정 삭제(`account-delete`, A63). 확인을 받고 지웁니다. 끝나면 진입 갈래가 다음 화면을 엽니다. */
export function AccountDeleteForm({
  isDeleting,
  onDelete,
}: {
  isDeleting: boolean;
  /** 실패를 알리는 것까지 맡습니다. */
  onDelete: () => Promise<void>;
}) {
  const messages = useMessages();
  const { colors } = useTheme();
  const dialogs = useDialogs();
  const runOnce = useSingleOpen();

  async function askAndDelete(): Promise<void> {
    const isConfirmed = await dialogs.ask({
      variant: 'destructive',
      title: messages.accountDeleteDeleteConfirm,
      confirm: messages.accountDeleteDeleteConfirmDelete,
      cancel: messages.accountDeleteDeleteConfirmCancel,
      testID: 'account-delete.delete.confirm',
    });
    if (isConfirmed) await onDelete();
  }

  return (
    <OnboardingPageLayout
      actions={
        <PrimaryButton
          testID="account-delete.cta.delete"
          variant="destructive"
          label={messages.accountDeleteCtaDelete}
          loading={isDeleting}
          onPress={() => {
            runOnce(askAndDelete);
          }}
        />
      }
    >
      <AppText testID="account-delete.title.head" type="title" accessibilityRole="header">
        {messages.accountDeleteTitleHead}
      </AppText>
      <AppText
        testID="account-delete.data.body"
        type="bodyUi"
        color={colors.textSecondary}
        style={styles.body}
      >
        {messages.accountDeleteDataBody}
      </AppText>
    </OnboardingPageLayout>
  );
}

const styles = StyleSheet.create({ body: { marginTop: space.s12 } });
