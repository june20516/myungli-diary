import type { ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import type { AppServices } from './app-services';

import { EvidenceUnlockedContext } from '@/design/components/sentence/depth-link';

const noInsight = createStore<null>(() => null);

/** 근거 열람 권한이 있는 동안 모든 화면의 근거 아이콘을 열린 모습으로 그립니다(D118 ②). */
export function EvidenceUnlockedScope({
  services,
  children,
}: {
  services: AppServices;
  children: ReactNode;
}) {
  const account = useStore(services.account);
  const insight = useStore(account?.insight.current ?? noInsight);
  return <EvidenceUnlockedContext value={insight !== null}>{children}</EvidenceUnlockedContext>;
}
