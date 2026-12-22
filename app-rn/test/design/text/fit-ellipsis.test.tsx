import { render } from '@testing-library/react-native';

import { DesignHarness } from '../../support/design-harness';

import { AppText } from '@/design/text/app-text';

const mockFitEllipsis = jest.fn((_viewTag: number) => Promise.resolve());
jest.mock('../../../modules/text-scale', () => ({
  fitEllipsisOnAndroid: (viewTag: number) => mockFitEllipsis(viewTag),
  isBoldTextOnAndroid: () => false,
}));
/** 시험 렌더러의 요소에는 네이티브 번호가 없어 정한 번호를 돌려줍니다. */
const rendererProxy = jest.requireMock<{ findNodeHandle: () => number | null }>(
  'react-native/Libraries/ReactNative/RendererProxy',
);
jest.spyOn(rendererProxy, 'findNodeHandle').mockReturnValue(7);

beforeEach(() => {
  mockFitEllipsis.mockClear();
});

const show = (numberOfLines?: number) =>
  render(
    <DesignHarness>
      <AppText type="bodyUi" {...(numberOfLines !== undefined && { numberOfLines })}>
        긴 글
      </AppText>
    </DesignHarness>,
  );

test('줄 수를 막은 글은 말줄임표의 자리를 글꼴에 맞춥니다', async () => {
  await show(1);
  expect(mockFitEllipsis).toHaveBeenCalledWith(7);
});

test('줄 수를 막지 않은 글은 그대로 둡니다', async () => {
  await show();
  expect(mockFitEllipsis).not.toHaveBeenCalled();
});
