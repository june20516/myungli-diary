import { openEnumValues } from '@/core/api/gen/schema';
import type { components } from '@/core/api/gen/schema';
import { isKnown } from '@/core/api/open-enum';
import type { EntryState } from '@/core/navigation/entry-state';

type Me = components['schemas']['Me'];

/** 진입 갈래를 정합니다. 순서는 IA spec §3입니다. */
export function computeEntry({
  isSupported,
  me,
  isNotificationUndecided,
}: {
  /** 앱 버전이 최소 버전 이상인지. */
  isSupported: boolean;
  /** 로그인한 계정. 로그아웃 상태면 null입니다. */
  me: Me | null;
  /** 이 기기의 알림을 정하지 않았는지(`not_asked`, D157 ②). */
  isNotificationUndecided: boolean;
}): EntryState {
  if (!isSupported) return 'forceUpdate';
  if (!me) return 'signedOut';
  if (needsUpdateToConsent(me)) return 'forceUpdate';
  if (me.consentRequired) return 'consentRequired';
  if (!me.hasProfile) return 'profileRequired';
  return isNotificationUndecided ? 'notifyAskRequired' : 'ready';
}

/** 필수 동의에 이 버전이 모르는 문서가 있는지. 동의 화면에 그릴 수도 보낼 수도 없어 업데이트로 보냅니다(A66). */
export const needsUpdateToConsent = (me: Me): boolean =>
  me.consentRequired &&
  me.requiredConsents.some(
    ({ document }) => !isKnown(openEnumValues['ConsentDocument.document'], document),
  );
