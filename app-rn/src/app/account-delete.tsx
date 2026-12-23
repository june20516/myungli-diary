import { useMessages } from '@/core/l10n/messages-context';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { InnerPage } from '@/design/components/frame/inner-page';
import { AccountDeleteForm } from '@/features/account/presentation/account-delete-form';
import { useAppServices } from '@/shell/app-services-context';

export default function AccountDeleteRoute() {
  const { accountDeleteBarTitle } = useMessages();
  const { deleteAccount } = useAppServices();
  const { isSubmitting, submit } = useSubmit();
  return (
    <InnerPage screenId="account-delete" title={accountDeleteBarTitle}>
      <AccountDeleteForm isDeleting={isSubmitting} onDelete={() => submit(deleteAccount)} />
    </InnerPage>
  );
}
