import { messagesByLanguage } from '@/core/l10n/messages';
import { unlockUntilText } from '@/features/depth/presentation/unlock-until-text';

const { ko, ja } = messagesByLanguage;
const end = '2026-10-13T06:05:00Z';
const korean = { messages: ko, language: 'ko', timezone: 'Asia/Seoul', is24Hour: false } as const;

test('광고로 열었으면 끝 시각입니다. 기기가 24시간제면 24시간 시각입니다(D132)', () => {
  const insight = { active: true, source: 'rewarded_ad', expiresAt: end } as const;
  expect(unlockUntilText(insight, korean)).toBe(
    ko.evidenceSheetUnlockUntilTime({ time: '오후 3:05' }),
  );
  expect(unlockUntilText(insight, { ...korean, is24Hour: true })).toBe(
    ko.evidenceSheetUnlockUntilTime({ time: '15:05' }),
  );
  expect(unlockUntilText(insight, { ...korean, messages: ja, language: 'ja' })).toBe(
    ja.evidenceSheetUnlockUntilTime({ time: '15:05' }),
  );
});

test.each(['ad_free_pass', 'subscription', 'not_yet_known'])(
  '%s로 열었으면 끝 날짜입니다',
  (source) => {
    const insight = { active: true, source: source as 'subscription', expiresAt: end };
    expect(unlockUntilText(insight, korean)).toBe(
      ko.evidenceSheetUnlockUntilDate({ date: '2026년 10월 13일' }),
    );
  },
);

test('끝을 모르면 없습니다', () => {
  expect(unlockUntilText({ active: true, source: 'subscription' }, korean)).toBeNull();
});
