import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { type Tab, TabBar, tabBar } from '@/design/components/frame/tab-bar';
import { haptics } from '@/design/interaction/haptics';

const HIDDEN = { includeHiddenElements: true };
const onSelect = jest.fn();
const onReselect = jest.fn();
let vibrate: jest.SpyInstance;

const bar = (selected: Tab) => (
  <DesignHarness>
    <TabBar selected={selected} onSelect={onSelect} onReselect={onReselect} />
  </DesignHarness>
);
const tab = (name: string) => screen.getByRole('tab', { name });
const sealOf = (id: Tab) => screen.queryByTestId(`tab-seal-${id}`, HIDDEN);

beforeEach(() => {
  jest.useFakeTimers();
  onSelect.mockClear();
  onReselect.mockClear();
  vibrate = jest.spyOn(haptics, 'selection').mockImplementation(() => undefined);
  vibrate.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

test('탭 넷을 이름, 역할, 선택으로 읽습니다', async () => {
  await render(bar('calendar'));
  expect(screen.getAllByRole('tab').map((item) => item.props.accessibilityLabel as string)).toEqual(
    ['오늘', '달력', '일기', '나'],
  );
  expect(tab('달력')).toBeSelected();
  expect(tab('오늘')).not.toBeSelected();
  expect(flatStyle(tab('오늘')).minHeight).toBe(tabBar.minTarget);
});

test('다른 탭을 누르면 진동하고 알립니다', async () => {
  await render(bar('today'));
  await fireEvent.press(tab('일기'));
  expect(onSelect).toHaveBeenCalledWith('diary');
  expect(onReselect).not.toHaveBeenCalled();
  expect(vibrate).toHaveBeenCalledTimes(1);
});

test('선택된 탭을 다시 누르면 진동 없이 다시 눌렀다고만 알립니다', async () => {
  await render(bar('calendar'));
  await fireEvent.press(tab('달력'));
  expect(onReselect).toHaveBeenCalledWith('calendar');
  expect(onSelect).not.toHaveBeenCalled();
  expect(vibrate).not.toHaveBeenCalled();
});

test('처음 도장은 움직이지 않고, 탭이 바뀌면 이전 도장이 지워지는 동안 새 도장이 찍힙니다', async () => {
  await render(bar('today'));
  expect(sealOf('today')).not.toBeNull();
  expect(sealOf('me')).toBeNull();
  expect(screen.getByTestId('icon-sun-regular', HIDDEN)).toBeTruthy();

  await screen.rerender(bar('me'));
  await advanceTime(50);
  const [erasing, stamping] = [sealOf('today'), sealOf('me')];
  if (!erasing || !stamping) throw new Error('두 도장이 함께 있어야 합니다');
  expect(animatedStyle(erasing).opacity).toBeLessThan(1);
  expect(animatedStyle(stamping).opacity).toBeLessThan(1);

  await advanceTime(1000);
  expect(sealOf('today')).toBeNull();
  expect(sealOf('me')).not.toBeNull();
});

test('선택된 탭만 Regular 아이콘이고 나머지는 Light입니다', async () => {
  await render(bar('diary'));
  for (const id of ['icon-sun-light', 'icon-calendarBlank-light', 'icon-user-light'])
    expect(screen.getByTestId(id, HIDDEN)).toBeTruthy();
  expect(screen.getByTestId('icon-notebook-regular', HIDDEN)).toBeTruthy();
  expect(screen.queryByTestId('icon-notebook-light', HIDDEN)).toBeNull();
});
