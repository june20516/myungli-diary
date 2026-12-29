import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

import { pathOf } from '@/core/ia/ia';
import { entryRedirect } from '@/core/navigation/entry-redirect';
import type { EntryState } from '@/core/navigation/entry-state';
import { createPendingDestination } from '@/core/navigation/pending-destination';
import { useDialogs } from '@/design/components/feedback/feedback-host';

export interface Entry {
  /** 아직 계산 전이거나 계산하지 못했으면 null입니다. */
  readonly state: EntryState | null;
  /** 로그인이 온보딩에서 받은 프로필을 저장하는 중인지(A79). */
  readonly isLoginCompleting: boolean;
}

/** `location`을 엽니다. 쌓인 화면은 걷습니다. */
type OpenLocation = (location: string) => void;

const OpenLocationContext = createContext<OpenLocation | null>(null);

/**
 * 알림처럼 화면 밖에서 온 목적지를 여는 함수. 진입 계산 전이면 기억했다가 계산 뒤에 열고, 지금 갈래가 허용하지
 * 않으면 갈래의 첫 화면을 엽니다.
 */
export function useOpenLocation(): OpenLocation {
  const open = use(OpenLocationContext);
  if (!open) throw new Error('EntryGate 아래에서 불러야 합니다');
  return open;
}

const SignedInContext = createContext(false);

/** 지금 갈래가 로그인한 계정의 것인지. 아니면 회원 화면을 만들지 않습니다. */
export const useIsSignedIn = (): boolean => use(SignedInContext);

const signedOutStates: ReadonlySet<EntryState | null> = new Set([null, 'signedOut', 'forceUpdate']);

/** 진입 갈래가 허용하는 화면에만 머물게 합니다. 갈래나 화면이 바뀔 때마다 다시 봅니다. */
export function EntryGate({ entry, children }: { entry: Entry; children: ReactNode }) {
  const { state, isLoginCompleting } = entry;
  const router = useRouter();
  const location = useCurrentLocation();
  const [pending] = useState(createPendingDestination);
  const dialogs = useDialogs();

  const reset = useCallback(
    (target: string) => {
      // 확인 창은 화면 밖에 그려져, 걷은 화면의 창이 남지 않게 함께 닫습니다.
      dialogs.cancelAll();
      if (router.canDismiss()) router.dismissAll();
      // 경로는 IA에서 만들므로 expo-router가 만든 경로 타입과 대조하지 않습니다.
      router.replace(target);
    },
    [router, dialogs],
  );

  useLayoutEffect(() => {
    const isAtLaunch = location === pathOf('launch');
    const target = entryRedirect({
      entry: state,
      location,
      pending: state !== null && isAtLaunch ? pending.take() : null,
      isLoginCompleting,
    });
    if (target !== null) reset(target);
  }, [state, isLoginCompleting, location, pending, reset]);

  const open = useMemo<OpenLocation>(
    () => (destination) => {
      if (state === null) {
        pending.remember(destination);
        return;
      }
      reset(entryRedirect({ entry: state, location: destination }) ?? destination);
    },
    [state, pending, reset],
  );
  return (
    <OpenLocationContext value={open}>
      <SignedInContext value={!signedOutStates.has(state)}>{children}</SignedInContext>
    </OpenLocationContext>
  );
}

/** 지금 화면의 경로와 query. */
function useCurrentLocation(): string {
  const path = usePathname();
  const params = useGlobalSearchParams();
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([name, value]) =>
      [value ?? []].flat().map((item): [string, string] => [name, item]),
    ),
  ).toString();
  return query ? `${path}?${query}` : path;
}
