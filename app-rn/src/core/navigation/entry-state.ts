/**
 * 앱을 열었을 때 보낼 갈래. 앞의 것이 먼저입니다.
 *
 * - `forceUpdate`: 앱을 업데이트해야 합니다.
 * - `signedOut`: 로그아웃 상태입니다.
 * - `consentRequired`: 필수 약관에 동의하지 않았습니다.
 * - `profileRequired`: 사주 프로필이 없습니다.
 * - `notifyAskRequired`: 이 기기의 알림 설정이 정해지지 않았습니다(D157 ②).
 * - `adConsentRequired`: 이번 실행에서 광고 동의를 아직 확인하지 않았습니다(D157 ①). 화면은 없습니다.
 * - `ready`: 모두 갖췄습니다.
 */
export const entryStates = [
  'forceUpdate',
  'signedOut',
  'consentRequired',
  'profileRequired',
  'notifyAskRequired',
  'adConsentRequired',
  'ready',
] as const;

export type EntryState = (typeof entryStates)[number];
