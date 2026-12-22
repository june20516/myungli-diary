import { View } from 'react-native';

/**
 * 안의 요소들을 재면 `widths`를 차례로 돌려줍니다. 요소는 안쪽부터, 같은 자리에서는 앞에서부터 잽니다.
 */
export function measureWidths(...widths: readonly number[]): void {
  let calls = 0;
  jest
    .spyOn(
      View.prototype as unknown as {
        measureLayout: (
          relativeTo: unknown,
          report: (x: number, y: number, width: number, height: number) => void,
        ) => void;
      },
      'measureLayout',
    )
    .mockImplementation((_, report) => {
      report(0, 0, widths[calls % widths.length] ?? 0, 20);
      calls += 1;
    });
}
