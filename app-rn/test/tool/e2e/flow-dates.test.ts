import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const SOURCE = readFileSync(join(__dirname, '../../../.maestro/support/dates.js'), 'utf8');

/** Maestro처럼 `TODAY`를 넣고 돌려 `output`을 읽습니다. */
function datesOn(today: string): unknown {
  const output: { dates?: unknown } = {};
  runInNewContext(SOURCE, { TODAY: today, output });
  return output.dates;
}

test.each([
  ['2026-10-13', '2026-11-15', '2026-10-10', 0],
  ['2026-11-01', '2026-12-15', '2026-10-29', 1],
  ['2026-11-02', '2026-12-15', '2026-10-30', 1],
  ['2026-01-31', '2026-02-15', '2026-01-28', 0],
  ['2026-12-31', '2027-01-15', '2026-12-28', 0],
  ['2027-01-01', '2027-02-15', '2026-12-29', 1],
  ['2028-03-02', '2028-04-15', '2028-02-28', 1],
])('오늘이 %s이면', (today, scheduleDay, diaryDay, monthsBackToDiaryDay) => {
  expect(datesOn(today)).toEqual({ scheduleDay, diaryDay, monthsBackToDiaryDay });
});
