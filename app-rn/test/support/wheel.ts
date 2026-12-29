import { act, fireEvent, screen } from '@testing-library/react-native';

import { wheel } from '@/design/components/input/wheel';

const HIDDEN = { includeHiddenElements: true };

export const wheelOf = (testID: string) => screen.getByTestId(testID);

/** 휠의 스크롤 뷰. 스크린리더에는 숨겨져 있습니다. */
export const wheelScrollOf = (testID: string) => screen.getByTestId(`${testID}-scroll`, HIDDEN);

export const wheelValue = (testID: string): unknown =>
  (wheelOf(testID).props.accessibilityValue as { text: string }).text;

/** 휠의 칸 수. 스크롤되는 높이에서 셉니다(글자 배율 1). */
export function wheelCount(testID: string): number {
  const [content] = wheelScrollOf(testID).queryAll(
    ({ props }) => typeof (props.style as { height?: unknown } | undefined)?.height === 'number',
  );
  const { height } = content?.props.style as { height: number };
  return height / wheel.rowHeight - (wheel.visibleRows - 1);
}

/** 휠을 `index` 칸까지 돌립니다. 멈춘 뒤의 일은 시계를 넘겨야 일어납니다. */
export const scrollWheel = (testID: string, index: number) =>
  fireEvent.scroll(wheelScrollOf(testID), {
    nativeEvent: { contentOffset: { x: 0, y: index * wheel.rowHeight } },
  });

/** 스크린리더의 값 올리기와 내리기. */
export const adjustWheel = (testID: string, actionName: 'increment' | 'decrement') =>
  act(() => {
    void fireEvent(wheelOf(testID), 'accessibilityAction', { nativeEvent: { actionName } });
  });

export const wheelActions = (testID: string): string[] =>
  (wheelOf(testID).props.accessibilityActions as { name: string }[]).map(({ name }) => name);
