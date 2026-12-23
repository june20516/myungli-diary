import { findScreen, isScreenId, pathOf, type ScreenId } from '../ia/ia';

import type { EntryState } from './entry-state';
import { LICENSE_PATH, LICENSES_PATH } from './license-paths';

/** 온보딩 입력 화면. 프로필 수정 모드(`?mode=edit`, A19)로도 엽니다. */
const inputSteps: ReadonlySet<ScreenId> = new Set([
  'onboard-call',
  'onboard-birth',
  'onboard-time',
  'onboard-gender',
  'birthplace',
]);

/** 온보딩 중에 열 수 있는 화면. 입력 단계와, 거기서 여는 약관과 계산 기준(D71)입니다. */
const onboardingScreens: ReadonlySet<ScreenId> = new Set([...inputSteps, 'legal', 'calc-basis']);

const homes: Readonly<Record<EntryState, ScreenId>> = {
  forceUpdate: 'force-update',
  signedOut: 'welcome',
  consentRequired: 'consent',
  profileRequired: 'onboard-call',
  notifyAskRequired: 'notify-ask',
  ready: 'today',
};

/** IA 화면에서 들어가는 하위 경로. 열 수 있는지는 그 화면과 같습니다. */
const subPaths: Readonly<Record<string, ScreenId>> = {
  [LICENSES_PATH]: 'legal',
  [LICENSE_PATH]: 'legal',
};

const launch = pathOf('launch');

/**
 * `location`(경로와 query)에서 보낼 곳. 그대로 두면 null입니다. 허용하는 위치는 그대로 두므로 되풀이해 불러도
 * 멈춥니다.
 */
export function entryRedirect({
  entry,
  location,
  pending,
  isLoginCompleting = false,
}: {
  /** 아직 계산 전이거나 계산하지 못했으면 null. launch에 모읍니다. */
  entry: EntryState | null;
  location: string;
  /** 계산 전에 열려던 위치. launch를 떠날 때 허용되면 그곳으로 갑니다. */
  pending?: string | null;
  /** 로그인이 온보딩에서 받은 프로필을 저장하는 중. 끝날 때까지 온보딩으로 보내지 않습니다(A79). */
  isLoginCompleting?: boolean;
}): string | null {
  const { path, id, isEditMode } = parse(location);
  if (entry === null) return path === launch ? null : launch;
  const home = pathOf(homes[entry]);
  // IA에 없는 경로(예: `/auth/apple`)는 갈래의 첫 화면으로 보냅니다.
  if (id === undefined) return home;
  if (id === 'launch') return pending && canRestore(entry, pending) ? pending : home;
  const isAllowed =
    (entry === 'profileRequired' && isLoginCompleting) || canStay(entry, id, isEditMode);
  return isAllowed ? null : home;
}

function canStay(entry: EntryState, id: ScreenId, isEditMode: boolean): boolean {
  switch (entry) {
    case 'forceUpdate':
      return id === 'force-update';
    case 'signedOut':
      return findScreen(id)?.auth !== 'member';
    case 'consentRequired':
      return id === 'consent' || id === 'legal';
    case 'profileRequired':
      return onboardingScreens.has(id);
    case 'notifyAskRequired':
      return id === 'notify-ask';
    case 'ready': {
      // 끝난 갈래의 화면은 다시 열지 않습니다. 온보딩으로 프로필을 다시 만들면 있던 것을 덮어씁니다.
      const isDone = id === 'consent' || id === 'notify-ask' || (inputSteps.has(id) && !isEditMode);
      return findScreen(id)?.auth !== 'guest' && !isDone;
    }
  }
}

/** 기억한 위치로 launch에서 바로 보낼 수 있는지. */
function canRestore(entry: EntryState, location: string): boolean {
  const { id } = parse(location);
  return (
    id !== undefined &&
    id !== 'launch' &&
    findScreen(id)?.presentation === 'page' &&
    entryRedirect({ entry, location }) === null
  );
}

function parse(location: string) {
  const [path = '', query] = location.split('?');
  const id = subPaths[path] ?? path.replace(/^\//, '');
  return {
    path,
    id: isScreenId(id) ? id : undefined,
    isEditMode: new URLSearchParams(query).get('mode') === 'edit',
  };
}
