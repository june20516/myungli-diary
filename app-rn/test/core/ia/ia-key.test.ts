import { iaKey } from '@/core/ia/ia-key';

test.each([
  ['evidence-sheet.lock.cta', 'evidenceSheetLockCta'],
  ['onboard-call', 'onboardCall'],
  ['system-push.morning.body', 'systemPushMorningBody'],
  ['today', 'today'],
])('%s → %s', (id, key) => {
  expect(iaKey(id)).toBe(key);
});
