import { useMessages } from '@/core/l10n/messages-context';
import { providerOrder } from '@/design/components/action/social-providers';
import { InnerPage } from '@/design/components/frame/inner-page';
import { LoginForm } from '@/features/auth/presentation/login-form';
import { useAppServices } from '@/shell/app-services-context';
import { useAppLocale } from '@/shell/use-app-locale';

export default function LoginRoute() {
  const { loginBarTitle } = useMessages();
  const { login } = useAppServices();
  const { language } = useAppLocale();
  return (
    <InnerPage screenId="login" title={loginBarTitle}>
      <LoginForm
        providers={providerOrder(language)}
        onSignIn={(provider, notifyDiscard) => login.signIn(provider, notifyDiscard)}
      />
    </InnerPage>
  );
}
