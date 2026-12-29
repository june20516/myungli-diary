import { render, screen } from '@testing-library/react-native';

import { advanceTime, DesignHarness } from '../../support/design-harness';

import { OfflineError } from '@/core/api/app-error';
import { messagesByLanguage } from '@/core/l10n/messages';
import { SKELETON_DELAY } from '@/design/components/feedback/skeleton';
import { SharePreviewSheet } from '@/features/today/presentation/share-preview-sheet';

const { ko } = messagesByLanguage;
const onRetry = jest.fn();
const onShare = jest.fn();

const show = (state: Parameters<typeof SharePreviewSheet>[0]['state']) =>
  render(
    <DesignHarness>
      <SharePreviewSheet state={state} onRetry={onRetry} onShare={onShare} />
    </DesignHarness>,
  );

afterEach(() => {
  jest.useRealTimers();
});

test('오늘 값이 아직 없으면 뼈대만 보이고 공유할 수 없습니다', async () => {
  jest.useFakeTimers();
  await show({ isFetching: true, data: undefined, error: null });
  await advanceTime(SKELETON_DELAY);
  expect(screen.getByLabelText(ko.skeletonLabel)).toBeTruthy();
  expect(screen.queryByTestId('share-preview.cta.share')).toBeNull();
});

test('오늘 값을 받지 못했으면 다시 받을 수 있습니다', async () => {
  await show({ isFetching: false, data: undefined, error: new OfflineError() });
  expect(screen.queryByTestId('share-preview.cta.share')).toBeNull();
  expect(screen.getByRole('button', { name: ko.actionRetry })).toBeTruthy();
});
