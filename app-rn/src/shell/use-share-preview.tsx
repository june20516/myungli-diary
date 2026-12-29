import type { AccountServices } from './account-services';
import { useAppServices } from './app-services-context';
import { useTodayState } from './use-today-state';

import { useMessages } from '@/core/l10n/messages-context';
import { guardUnexpected } from '@/core/platform/crash-reporter';
import { useOffscreenCapture } from '@/core/rendering/offscreen-host';
import { useSheets } from '@/design/components/frame/sheet-host';
import {
  SHARE_IMAGE_PIXEL_RATIO,
  ShareImage,
  shareImage,
  type ShareImageProps,
  shareImageVariants,
} from '@/design/components/today/share-image';
import { BoldTextContext } from '@/design/text/bold-text';
import { SharePreviewSheet } from '@/features/today/presentation/share-preview-sheet';

/** 공유 미리보기 시트를 엽니다. 시트가 닫히면 끝납니다. */
export function useSharePreview(account: AccountServices): () => Promise<unknown> {
  const sheets = useSheets();
  const { shareLabel } = useMessages();
  return () =>
    sheets.open({
      size: 'half',
      label: shareLabel,
      screenId: 'share-preview',
      content: () => <AccountSharePreview account={account} />,
    });
}

function AccountSharePreview({ account }: { account: AccountServices }) {
  const { state, retry } = useTodayState(account);
  return <SharePreviewSheet state={state} onRetry={retry} onShare={useShareImage()} />;
}

/** 그림을 PNG로 만들어 태그라인과 함께 OS 공유 시트로 보냅니다(D47). */
function useShareImage(): (image: ShareImageProps) => Promise<void> {
  const { shareSheet, reporter } = useAppServices();
  const { sharePreviewImageTagline } = useMessages();
  const capture = useOffscreenCapture();
  return (image) =>
    guardUnexpected(reporter, async () => {
      const png = await capture({
        width: shareImage.width,
        height: shareImageVariants[image.variant].height,
        pixelRatio: SHARE_IMAGE_PIXEL_RATIO,
        // 어느 기기에서나 같은 그림이 나가도록 기기의 굵은 글자 설정을 따르지 않습니다.
        render: (onReady) => (
          <BoldTextContext value={false}>
            <ShareImage {...image} onReady={onReady} />
          </BoldTextContext>
        ),
      });
      await shareSheet.sharePng(png, sharePreviewImageTagline);
    });
}
