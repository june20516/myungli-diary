import { useEffect, useEffectEvent, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import lockup from '../../../../assets/brand/myungli/lockup.png';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { FixedTextScale } from '../../text/text-scale';
import { useInlineFrames } from '../../text/use-inline-frames';
import { ThemeProvider, useTheme } from '../../theme/theme';
import { cssGradient } from '../../tokens/css-gradient';
import { radii, shadows, space, type TypeTokens } from '../../tokens/gen/tokens';
import { SeepOnChange } from '../feedback/seep-presence';
import { RenderedTextView } from '../sentence/rendered-text-view';
import { SentenceBlock, sentenceBlockVariants } from '../sentence/sentence-block';

import { DayCharacterBadge } from './day-character';
import { firstSentence } from './first-sentence';
import { LuckyChip, luckyChip, type LuckyItem } from './lucky-card';

import type { components } from '@/core/api/gen/schema';
import { plainTextOf } from '@/core/api/rendered-text';
import { useMessages } from '@/core/l10n/messages-context';
import { flatScale } from '@/core/rendering/flat-scale';

type Schemas = components['schemas'];

/** 그림의 폭. 세 배로 그려 1080px이 됩니다. */
const WIDTH = 360;
export const SHARE_IMAGE_PIXEL_RATIO = 3;

/** 배치가 이만큼 그대로면 다 그려진 것으로 봅니다. */
export const SETTLE_MS = 150;

/** 비율마다의 높이와 담는 내용(`share-image` `variants`). */
export const shareImageVariants = {
  /** 9:16 */
  story: { height: 640, chips: 4, sentenceLines: undefined, hasReason: true },
  /** 4:5 */
  feed: { height: 450, chips: 3, sentenceLines: 2, hasReason: false },
  /** 1:1. 첫 문장만 담습니다. */
  square: { height: 360, chips: 3, sentenceLines: undefined, hasReason: false },
} as const;

export type ShareImageVariant = keyof typeof shareImageVariants;

export const shareImage = {
  width: WIDTH,
  // `Image`는 자산의 원래 폭을 기본으로 쓰므로 폭도 줍니다.
  logo: { width: (28 * 1047) / 288, height: 28 },
  gaps: { sentence: space.s16, reason: space.s12, chips: space.s20 },
} as const;

export interface ShareImageProps {
  variant: ShareImageVariant;
  /** 언어에 맞춘 날짜. */
  date: string;
  dayKind: Schemas['DayKind'];
  dayKindLabel: string;
  sentence: Schemas['RenderedText'];
  /** `story`에서만 보입니다. */
  reason?: Schemas['RenderedText'] | undefined;
  /** 행운 항목 전부. 비율에 맞게 골라 담습니다. */
  items: readonly LuckyItem[];
  /** 아래의 앱 이름. */
  footer: string;
  /** 로고를 읽고 문장의 줄 수와 배율까지 정해지면 부릅니다. 로고를 읽지 못하면 부르지 않습니다. */
  onReady?: (() => void) | undefined;
}

/**
 * 공유 이미지(`share-image`). 오늘 문장과 행운 칩, 로고를 한 장에 담습니다.
 *
 * 어느 기기에서나 같은 그림이어야 하므로 크기가 정해져 있고, 늘 라이트 색이며, 기기 글자 크기를 따르지
 * 않습니다(V5). 스크린리더는 그림 하나로 읽습니다.
 */
export function ShareImage(props: ShareImageProps) {
  const { shareImageSemantics } = useMessages();
  return (
    <View
      testID="share-image"
      accessible
      accessibilityRole="image"
      accessibilityLabel={shareImageSemantics}
      accessibilityValue={{ text: plainTextOf(props.sentence) }}
    >
      <View {...hiddenFromReader}>
        <ThemeProvider scheme="light">
          <FixedTextScale>
            <Canvas {...props} />
          </FixedTextScale>
        </ThemeProvider>
      </View>
    </View>
  );
}

function Canvas(props: ShareImageProps) {
  const { colors, gradients } = useTheme();
  const { height } = shareImageVariants[props.variant];
  const [isLogoLoaded, setLogoLoaded] = useState(false);
  return (
    <View
      testID="share-image-canvas"
      style={[styles.canvas, { height, backgroundImage: cssGradient(gradients.today) }]}
    >
      <AppText type="captionMd" color={colors.textSecondary}>
        {props.date}
      </AppText>
      <Content {...props} onSettled={isLogoLoaded ? props.onReady : undefined} />
      <View style={styles.bottom}>
        {/* Android는 그림을 서서히 나타내므로 끕니다. 기본값 `cover`는 폭을 반올림한 만큼 끝 획을 자릅니다. */}
        <Image
          testID="share-image-logo"
          source={lockup}
          fadeDuration={0}
          resizeMode="stretch"
          onLoad={() => {
            setLogoLoaded(true);
          }}
          style={styles.logo}
        />
        <AppText type="captionSm" color={colors.textSecondary}>
          {props.footer}
        </AppText>
      </View>
    </View>
  );
}

/**
 * 가운데 내용. 자리보다 길면 `minContentScale`까지 줄이고, 그래도 길면 문장을 말줄임합니다.
 */
function Content({
  variant,
  dayKind,
  dayKindLabel,
  sentence,
  reason,
  items,
  onSettled,
}: Omit<ShareImageProps, 'date' | 'footer' | 'onReady'> & {
  /** 다시 재어도 배치가 바뀌지 않으면 부릅니다. */
  onSettled: (() => void) | undefined;
}) {
  const { colors, type } = useTheme();
  const { height: lineHeight } = useLineMetrics(sentenceBlockVariants.card.line);
  const { hasReason, sentenceLines } = shareImageVariants[variant];
  const {
    frames: { room, content, sentence: sentenceFrame },
    box,
    inlineRef,
  } = useInlineFrames();
  const isMeasured = room !== undefined && content !== undefined && sentenceFrame !== undefined;
  const fittingLines = isMeasured
    ? linesWithin(
        room.height / minContentScale(type) - (content.height - sentenceFrame.height),
        lineHeight,
      )
    : Infinity;
  const maxLines = Math.min(sentenceLines ?? Infinity, fittingLines);
  const scale = isMeasured ? Math.min(1, room.height / content.height) : 1;
  const shown = variant === 'square' ? firstSentenceOf(sentence) : sentence;
  useSettled(isMeasured ? onSettled : undefined, [room, content, sentenceFrame]);
  return (
    <View {...box} style={styles.room}>
      <View ref={inlineRef('room')} style={StyleSheet.absoluteFill} />
      <View
        ref={inlineRef('content')}
        testID="share-image-content"
        style={[styles.content, { transform: flatScale(scale) }]}
      >
        <DayCharacterBadge kind={dayKind} label={dayKindLabel} />
        <View ref={inlineRef('sentence')} testID="share-image-sentence" style={styles.sentence}>
          <SentenceBlock variant="card" text={shown} {...(maxLines !== Infinity && { maxLines })} />
        </View>
        {hasReason && reason && plainTextOf(reason) !== '' && (
          <View testID="share-image-reason" style={styles.reason}>
            <RenderedTextView text={reason} type="captionLg" color={colors.textSecondary} />
          </View>
        )}
        <View style={styles.chips}>
          {chipsOf(variant, items).map((item) => (
            <LuckyChip key={item.variant} item={item} />
          ))}
        </View>
      </View>
    </View>
  );
}

/** `frames`가 한동안 그대로면 `onSettled`를 부릅니다. */
function useSettled(onSettled: (() => void) | undefined, frames: readonly unknown[]): void {
  const isWaiting = onSettled !== undefined;
  const settle = useEffectEvent(() => onSettled?.());
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setTimeout(() => {
      settle();
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWaiting, ...frames]);
}

/** 줄어든 문장이 같은 그림 안의 이유보다 작아지지 않는 배율. 이 아래로는 줄이지 않습니다. */
export const minContentScale = ({ captionLg, sentenceCard }: TypeTokens): number =>
  Math.min(1, captionLg.fontSize / sentenceCard.fontSize);

/** 소수 오차로 마지막 줄이 잘리지 않게 두는 여유. */
const TOLERANCE = 0.5;

/** `height`에 들어가는 줄 수. 한 줄은 남깁니다. */
const linesWithin = (height: number, lineHeight: number): number =>
  Math.max(1, Math.floor((height + TOLERANCE) / lineHeight));

const firstSentenceOf = (sentence: Schemas['RenderedText']): Schemas['RenderedText'] => ({
  segments: [{ text: firstSentence(plainTextOf(sentence)) }],
});

/** 비율이 담는 칩. 색은 첫째 색 하나(D119 ④), 시간은 낮 하나만 담고(V116) `story`가 아니면 시간을 뺍니다. */
export function chipsOf(variant: ShareImageVariant, items: readonly LuckyItem[]): LuckyItem[] {
  return items
    .filter((item) => item.variant !== 'time' || (item.period === 'day' && variant === 'story'))
    .slice(0, shareImageVariants[variant].chips)
    .map((item) => (item.variant === 'color' ? { ...item, second: undefined } : item));
}

/**
 * 화면의 미리보기(`share-image` `preview`). 폭은 부모가 정하고, 그림을 그 폭에 맞춰 줄입니다. 비율이 바뀌면
 * 새로 스며 나타납니다.
 */
export function ShareImagePreview(props: ShareImageProps) {
  const {
    frames: { frame },
    box,
    inlineRef,
  } = useInlineFrames();
  const { height } = shareImageVariants[props.variant];
  return (
    <SeepOnChange
      changeKey={props.variant}
      testID="share-image-preview"
      style={{ aspectRatio: WIDTH / height }}
    >
      <View {...box} style={styles.shadow}>
        <View style={styles.clip}>
          <View ref={inlineRef('frame')} style={StyleSheet.absoluteFill} />
          <View
            testID="share-image-scaled"
            style={[styles.scaled, { transform: [{ scale: (frame?.width ?? WIDTH) / WIDTH }] }]}
          >
            <ShareImage {...props} />
          </View>
        </View>
      </View>
    </SeepOnChange>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: WIDTH,
    paddingTop: space.s32,
    paddingHorizontal: space.s24,
    paddingBottom: space.s24,
  },
  // `scroll`이 아니면 Yoga가 긴 문장의 높이를 자리만큼 눌러, 넘치는 양을 잴 수 없습니다.
  room: { flex: 1, justifyContent: 'center', overflow: 'scroll' },
  // 내용이 자리보다 길어도 줄어들지 않고, 가운데를 지킨 채 왼쪽을 기준으로 작아집니다.
  content: { flexShrink: 0, transformOrigin: 'left center' },
  sentence: { marginTop: shareImage.gaps.sentence },
  reason: { marginTop: shareImage.gaps.reason },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: luckyChip.rowGap,
    marginTop: shareImage.gaps.chips,
  },
  bottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  logo: shareImage.logo,
  shadow: { flex: 1, borderRadius: radii.md, boxShadow: shadows.raised },
  clip: { flex: 1, borderRadius: radii.md, overflow: 'hidden' },
  scaled: { width: WIDTH, transformOrigin: 'top left' },
});
