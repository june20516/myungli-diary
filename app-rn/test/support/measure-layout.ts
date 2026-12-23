import { View } from 'react-native';

interface Box {
  readonly top?: number;
  readonly width?: number;
  readonly height?: number;
}

/**
 * 안의 요소들을 재면 `boxes`를 차례로 돌려줍니다. 요소는 안쪽부터, 같은 자리에서는 앞에서부터 잽니다.
 */
export function measureBoxes(...boxes: readonly Box[]): void {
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
      const { top = 0, width = 0, height = 20 } = boxes[calls % boxes.length] ?? {};
      report(0, top, width, height);
      calls += 1;
    });
}

export const measureWidths = (...widths: readonly number[]): void => {
  measureBoxes(...widths.map((width) => ({ width })));
};

/** `measure`가 화면 위에서 이만큼 내려온 자리라고 답하게 합니다. Jest는 답하지 않습니다. */
export function measureAt(top: number): void {
  type Measure = (callback: (...box: number[]) => void) => void;
  jest
    .spyOn(View.prototype as unknown as { measure: Measure }, 'measure')
    .mockImplementation((callback) => {
      callback(0, 0, 100, 48, 0, top);
    });
}
