import { calendarDate } from '@/core/clock/calendar-date';
import { diaryEditTargetOf } from '@/features/diary/model/diary-edit-target';

const today = calendarDate(2026, 10, 13);

test('id가 있으면 date보다 앞서 그 일기를 고칩니다', () => {
  expect(diaryEditTargetOf({ id: 'x', date: '2026-10-12' }, today)).toEqual({
    kind: 'existing',
    id: 'x',
  });
});

test('date만 있으면 그날 새 일기입니다', () => {
  expect(diaryEditTargetOf({ date: '2026-10-12' }, today)).toEqual({
    kind: 'new',
    date: '2026-10-12',
  });
});

test.each([{}, { id: '', date: 'nope' }])('읽을 수 없으면 오늘 새 일기입니다: %j', (query) => {
  expect(diaryEditTargetOf(query, today)).toEqual({ kind: 'new', date: today });
});
