import { render, screen } from '@testing-library/react-native';

import { advanceTime, DesignHarness, setFontScale } from '../../support/design-harness';

import { calendarDate } from '@/core/clock/calendar-date';
import { messagesByLanguage } from '@/core/l10n/messages';
import { DaySheet } from '@/features/calendar/presentation/day-sheet';

jest.mock('@/design/components/frame/sheet-scroll-view', () => ({
  SheetScrollView: ({ children }: { children: React.ReactNode }) => children,
}));

const { ko } = messagesByLanguage;
const waiting = { data: undefined, error: null, isFetching: true };

beforeEach(() => {
  jest.useFakeTimers();
  setFontScale(1);
});
afterEach(() => {
  jest.useRealTimers();
});

/** 달 길흉을 기다리는 그날 시트에 보이는 구역 제목. */
async function waitingTitles(diaries: undefined | null) {
  await render(
    <DesignHarness>
      <DaySheet
        date={calendarDate(2026, 10, 20)}
        day={waiting}
        onRetry={jest.fn()}
        names={waiting}
        schedules={waiting}
        onRetrySchedules={jest.fn()}
        diaries={diaries}
        onDictionaryGaps={jest.fn()}
        exits={{
          explain: jest.fn(),
          addEvent: jest.fn(),
          editEvent: jest.fn(),
          writeDiary: jest.fn(),
          viewDiary: jest.fn(),
        }}
      />
    </DesignHarness>,
  );
  await advanceTime(400);
  return [ko.daySheetVerdictTitle, ko.todayEventTitle, ko.daySheetDiaryOpen].filter((title) =>
    screen.queryByText(title, { includeHiddenElements: true }),
  );
}

test('기다리는 동안 일기 제목은 오늘과 지난 날에만 있습니다(D49)', async () => {
  expect(await waitingTitles(undefined)).toHaveLength(3);
  await screen.unmount();
  expect(await waitingTitles(null)).toEqual([ko.daySheetVerdictTitle, ko.todayEventTitle]);
});
