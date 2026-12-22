import { act, renderHook } from '@testing-library/react-native';

import { openRing, useSheetOpen } from '@/design/elements/open-ring';
import { lightColors } from '@/design/tokens/gen/tokens';

test('누름이 연 시트가 닫힐 때까지만 열림입니다', async () => {
  const sheet = Promise.withResolvers<undefined>();
  const { result } = await renderHook(() => useSheetOpen(() => sheet.promise));
  expect(result.current.isOpen).toBe(false);

  await act(() => result.current.press?.());
  expect(result.current.isOpen).toBe(true);

  await act(() => {
    sheet.resolve(undefined);
    return sheet.promise;
  });
  expect(result.current.isOpen).toBe(false);
});

test('Promise를 돌려주지 않는 누름은 열림 표시가 없습니다', async () => {
  const onPress = jest.fn();
  const { result } = await renderHook(() => useSheetOpen(onPress));

  await act(() => result.current.press?.());
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(result.current.isOpen).toBe(false);
});

test('누름이 없으면 누를 수 없습니다', async () => {
  const { result } = await renderHook(() => useSheetOpen(undefined));
  expect(result.current.press).toBeUndefined();
});

test('테두리는 1.5dp action.primary입니다', () => {
  expect(openRing(lightColors)).toEqual({
    borderWidth: 1.5,
    borderColor: lightColors.actionPrimary,
  });
});
