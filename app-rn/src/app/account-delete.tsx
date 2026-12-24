import { useMessages } from '@/core/l10n/messages-context';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InnerPage } from '@/design/components/frame/inner-page';
import { AccountDeleteForm } from '@/features/account/presentation/account-delete-form';
import { useAppServices } from '@/shell/app-services-context';
import { useHoldGoingBack } from '@/shell/use-hold-going-back';

export default function AccountDeleteRoute() {
  const { accountDeleteBarTitle } = useMessages();
  const { deleteAccount } = useAppServices();
  const { isSubmitting, submit } = useSubmit();
  // 떠나면 지우지 못했을 때 알릴 곳이 없습니다.
  useHoldGoingBack(isSubmitting);
  return (
    <InnerPage screenId="account-delete" title={accountDeleteBarTitle} hasBack={!isSubmitting}>
      <AccountDeleteForm isDeleting={isSubmitting} onDelete={() => submit(deleteAccount)} />
    </InnerPage>
  );
}
