import type { components } from '@/core/api/gen/schema';
import { computeEntry } from '@/shell/entry/compute-entry';

type Me = components['schemas']['Me'];

const terms = { document: 'terms', version: '1' } as const;
const unknownDocument = { document: 'biometrics' as '(모르는 값)', version: '1' };

const meWith = (change: Partial<Me> = {}): Me => ({
  accountId: 'account',
  consentRequired: false,
  requiredConsents: [],
  hasProfile: true,
  adFree: { active: false },
  insight: { active: false },
  ...change,
});
const entryOf = (change: Partial<Parameters<typeof computeEntry>[0]> = {}) =>
  computeEntry({ isSupported: true, me: meWith(), isNotificationUndecided: false, ...change });

const consentRequired = { consentRequired: true, requiredConsents: [terms] };
const noProfile = { hasProfile: false };

test('모두 갖추면 ready', () => {
  expect(entryOf()).toBe('ready');
});

test('앱 버전이 낮으면 다른 조건보다 먼저 막습니다', () => {
  expect(entryOf({ isSupported: false })).toBe('forceUpdate');
  expect(entryOf({ isSupported: false, me: null })).toBe('forceUpdate');
});

test('로그아웃 상태면 이 기기의 알림과 상관없이 signedOut', () => {
  expect(entryOf({ me: null, isNotificationUndecided: true })).toBe('signedOut');
});

test('약관 동의가 프로필과 알림보다 먼저입니다', () => {
  const me = meWith({ ...consentRequired, ...noProfile });
  expect(entryOf({ me, isNotificationUndecided: true })).toBe('consentRequired');
});

test('프로필이 이 기기의 알림보다 먼저입니다', () => {
  const me = meWith(noProfile);
  expect(entryOf({ me, isNotificationUndecided: true })).toBe('profileRequired');
});

test('이 기기의 알림을 정하지 않았으면 notifyAskRequired(D157 ②)', () => {
  expect(entryOf({ isNotificationUndecided: true })).toBe('notifyAskRequired');
});

test('이 앱이 모르는 필수 동의가 있으면 업데이트로 보냅니다(A66)', () => {
  const requiredConsents = [terms, unknownDocument];
  expect(entryOf({ me: meWith({ consentRequired: true, requiredConsents }) })).toBe('forceUpdate');
  // 동의가 필요 없으면 목록에 모르는 문서가 있어도 막지 않습니다.
  expect(entryOf({ me: meWith({ requiredConsents }) })).toBe('ready');
});
