import type { ReactNode } from 'react';
import { useStore } from 'zustand';

import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';

/** 로그인한 계정으로 그리는 화면. 로그아웃해 다음 화면으로 넘어가는 사이에는 비어 있습니다. */
export function AccountScreen({ children }: { children: (account: AccountServices) => ReactNode }) {
  const account = useStore(useAppServices().account);
  return account && children(account);
}
