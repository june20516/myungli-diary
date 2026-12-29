import { type ReactNode, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { TodayContent } from '../application/today-content';

import { shareImageContentOf } from './share-image-content';

import { useClock } from '@/core/clock/clock-context';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';
import { PrimaryButton, primaryButtonHeights } from '@/design/components/action/primary-button';
import type { AsyncState } from '@/design/components/feedback/screen-state';
import { ToastAnchor } from '@/design/components/feedback/toast-anchor';
import { useSubmit } from '@/design/components/feedback/use-submit';
import { SheetScreenState } from '@/design/components/frame/sheet-screen-state';
import { Segmented, segmented } from '@/design/components/input/segmented';
import {
  shareImage,
  ShareImagePreview,
  type ShareImageProps,
  type ShareImageVariant,
  shareImageVariants,
} from '@/design/components/today/share-image';
import { SkeletonBone } from '@/design/elements/skeleton-bone';
import { useInlineFrames } from '@/design/text/use-inline-frames';
import { radii, space } from '@/design/tokens/gen/tokens';

/** 미리보기의 최대 높이. 9:16이 시트를 가득 채우지 않게 합니다. */
const PREVIEW_MAX_HEIGHT = 360;

/** 공유 미리보기 시트(`share-preview`): 비율 고르기, 미리보기, 공유 버튼. */
export function SharePreviewSheet({
  state,
  onRetry,
  onShare,
}: {
  state: AsyncState<TodayContent>;
  onRetry: () => unknown;
  /** 이 그림을 OS 공유 시트로 보냅니다. 시트가 닫히면 끝납니다. */
  onShare: (image: ShareImageProps) => Promise<void>;
}) {
  const [variant, setVariant] = useState<ShareImageVariant>('story');
  return (
    <SheetScreenState
      state={state}
      onRetry={onRetry}
      fillsSkeleton
      skeleton={<SharePreviewSkeleton variant={variant} />}
      dataWithNotice={(content, notice) => (
        <SharePreview
          content={content}
          notice={notice}
          variant={variant}
          onVariantChange={setVariant}
          onShare={onShare}
        />
      )}
    />
  );
}

function SharePreview({
  content,
  notice,
  variant,
  onVariantChange,
  onShare,
}: {
  content: TodayContent;
  notice: ReactNode;
  variant: ShareImageVariant;
  onVariantChange: (variant: ShareImageVariant) => void;
  onShare: (image: ShareImageProps) => Promise<void>;
}) {
  const messages = useMessages();
  const language = useLanguage();
  const { timezone } = useClock();
  const { isSubmitting, submit } = useSubmit();
  const image = useMemo(
    () => ({ variant, ...shareImageContentOf({ content, messages, language, timezone }) }),
    [variant, content, messages, language, timezone],
  );
  return (
    <View style={styles.fits}>
      {notice}
      <Segmented
        slotId="share-preview.ratio.label"
        label={messages.sharePreviewRatioGroup}
        items={[
          { value: 'story', label: messages.sharePreviewRatioLabelStory },
          { value: 'feed', label: messages.sharePreviewRatioLabelFeed },
          { value: 'square', label: messages.sharePreviewRatioLabelSquare },
        ]}
        selected={variant}
        // 그리는 동안 비율이 바뀌어 보이는 것과 다른 그림이 나가지 않게 합니다.
        onChange={isSubmitting ? undefined : onVariantChange}
      />
      <PreviewRoom variant={variant}>
        <ShareImagePreview {...image} />
      </PreviewRoom>
      <ToastAnchor>
        <PrimaryButton
          testID="share-preview.cta.share"
          label={messages.sharePreviewCtaShare}
          loading={isSubmitting}
          onPress={() => void submit(() => onShare(image))}
        />
      </ToastAnchor>
    </View>
  );
}

/**
 * 미리보기 자리. 시트에 남는 높이를 모두 쓰고, 미리보기는 그 가운데에서 비율을 지키며 줄어듭니다. 그래서 공유 버튼이
 * 늘 보입니다.
 */
function PreviewRoom({ variant, children }: { variant: ShareImageVariant; children: ReactNode }) {
  const window = useWindowDimensions();
  const {
    frames: { room },
    box,
    inlineRef,
  } = useInlineFrames();
  const height = Math.min(room?.height ?? PREVIEW_MAX_HEIGHT, PREVIEW_MAX_HEIGHT);
  const width = (height * shareImage.width) / shareImageVariants[variant].height;
  return (
    <View {...box} testID="share-preview.room" style={[styles.room, { height: window.height }]}>
      <View ref={inlineRef('room')} style={StyleSheet.absoluteFill} />
      <View testID="share-preview.frame" style={[styles.frame, { width, height }]}>
        {children}
      </View>
    </View>
  );
}

function SharePreviewSkeleton({ variant }: { variant: ShareImageVariant }) {
  return (
    <View style={styles.fits}>
      <SkeletonBone height={segmented.trackHeight} borderRadius={radii.full} />
      <PreviewRoom variant={variant}>
        <SkeletonBone height="100%" borderRadius={radii.md} index={1} />
      </PreviewRoom>
      <SkeletonBone height={primaryButtonHeights.regular} borderRadius={radii.md} index={2} />
    </View>
  );
}

const styles = StyleSheet.create({
  fits: { flexShrink: 1, paddingBottom: space.s24 },
  room: {
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.s16,
    marginBottom: space.s24,
  },
  frame: { maxWidth: '100%', justifyContent: 'center' },
});
