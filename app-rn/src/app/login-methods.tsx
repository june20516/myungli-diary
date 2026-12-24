import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { providerOrder } from '@/design/components/action/social-providers';
import { InnerPage } from '@/design/components/frame/inner-page';
import { LoginMethodsBody } from '@/features/account/presentation/login-methods-body';
import { useAppServices } from '@/shell/app-services-context';
import { useOpenScreen } from '@/shell/use-open-screen';

export default function LoginMethodsRoute() {
  const { loginMethodsBarTitle } = useMessages();
  const language = useLanguage();
  const { loginMethods } = useAppServices();
  const openScreen = useOpenScreen();
  const { refetch, ...linked } = useQuery(loginMethods.linked);
  useReturned(refetch);

  return (
    <InnerPage screenId="login-methods" title={loginMethodsBarTitle}>
      <LoginMethodsBody
        linked={linked}
        providers={providerOrder(language)}
        methods={loginMethods}
        onReload={refetch}
        onOpenMerge={() => {
          openScreen('account-merge');
        }}
      />
    </InnerPage>
  );
}

/** 위에 연 화면에서 돌아올 때마다 `action`을 합니다. 처음 열릴 때는 하지 않습니다. */
function useReturned(action: () => unknown): void {
  const hasOpened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasOpened.current) action();
      hasOpened.current = true;
    }, [action]),
  );
}
