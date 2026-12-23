import { fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DesignHarness, setFontScale } from '../../../support/design-harness';

import { calendarDate, monthOf } from '@/core/clock/calendar-date';
import { SheetHost, useSheets } from '@/design/components/frame/sheet-host';
import { MonthDatePicker } from '@/design/components/input/month-date-picker';

const TODAY = calendarDate(2026, 10, 13);
const onSelect = jest.fn();
const onMonthChange = jest.fn();
const onConfirm = jest.fn();

function OpenSheet({ children }: { children: ReactNode }) {
  const sheets = useSheets();
  useEffect(() => {
    void sheets.open({ size: 'half', label: '날짜', content: () => children });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 한 번만 엽니다.
  }, []);
  return null;
}

const show = ({ canConfirm = true } = {}) =>
  render(
    <GestureHandlerRootView>
      <DesignHarness>
        <SheetHost>
          <OpenSheet>
            <MonthDatePicker
              month={monthOf(TODAY)}
              selected={TODAY}
              today={TODAY}
              diaryDates={new Set([TODAY, calendarDate(2026, 10, 12)])}
              onSelect={onSelect}
              onMonthChange={onMonthChange}
              confirm={{ label: '10월 13일 일기', onPress: canConfirm ? onConfirm : undefined }}
            />
          </OpenSheet>
        </SheetHost>
      </DesignHarness>
    </GestureHandlerRootView>,
  );
const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  setFontScale(1);
  jest.clearAllMocks();
});

test('칸은 날짜와 요일, 일기 있음, 오늘을 읽습니다', async () => {
  await show();
  expect(screen.getByLabelText('10월 13일 화요일, 일기 있음, 오늘')).toBeTruthy();
  expect(screen.getByLabelText('10월 12일 월요일, 일기 있음')).toBeTruthy();
  expect(screen.getByLabelText('10월 2일 금요일')).toBeTruthy();
});

test('지난 날은 고르고 오늘 뒤는 고를 수 없습니다', async () => {
  await show();
  await fireEvent.press(screen.getByLabelText('10월 20일 화요일'));
  expect(onSelect).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('10월 2일 금요일'));
  expect(onSelect).toHaveBeenCalledWith('2026-10-02');
});

test('오늘이 든 달 뒤로는 넘기지 않습니다', async () => {
  await show();
  await fireEvent.press(button('다음 달'));
  expect(onMonthChange).not.toHaveBeenCalled();
  await fireEvent.press(button('이전 달'));
  expect(onMonthChange).toHaveBeenCalledWith('2026-09');
});

test('아래 버튼은 고른 날짜로 엽니다', async () => {
  await show();
  await fireEvent.press(button('10월 13일 일기'));
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('그날 일기를 다 채웠으면 버튼만 꺼지고 날짜는 고를 수 있습니다', async () => {
  await show({ canConfirm: false });
  expect(button('10월 13일 일기')).toBeDisabled();
  await fireEvent.press(screen.getByLabelText('10월 12일 월요일, 일기 있음'));
  expect(onSelect).toHaveBeenCalledWith('2026-10-12');
});
