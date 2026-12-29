import { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import type { HitSlop } from '../../interaction/hit-slop';
import { AppText } from '../../text/app-text';
import { ClippedLines } from '../../text/clipped-lines';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';
import { termPadding, TermToken } from '../sentence/term-token';

/** 사주 표 칸의 십성, 12운성, 신살 라벨(V49). */
export interface LuckLabel {
  /** 사전의 이름. 없으면 한자입니다. */
  readonly text: string;
  /** 풀이 시트를 엽니다. 없으면 칩이 아닌 글자입니다. */
  readonly onPress?: SheetPress | undefined;
}

export const LUCK_LABEL_LINES = 2;

/** 낱말의 제 폭을 재려고 넉넉히 준 폭. */
const ROOM = 1000;

/**
 * 칸 가운데의 라벨. 낱말 단위로 두 줄까지 바꾸고, 낱말 하나가 칸보다 넓으면 글자를 줄입니다. 말줄임하지 않습니다.
 */
export function LuckLabelView({
  label: { text, onPress },
  width,
  hitSlop,
  onHeight,
}: {
  label: LuckLabel;
  /** 칸의 폭. 아직 재지 못했으면 없습니다. */
  width: number | undefined;
  hitSlop?: HitSlop;
  /** 라벨의 높이를 알립니다. 화면에 보이기 전에 부릅니다. */
  onHeight?: (height: number) => void;
}) {
  const { colors } = useTheme();
  const { frames, box, inlineRef } = useInlineFrames();
  const height = frames.label?.height;
  useLayoutEffect(() => {
    if (height !== undefined) onHeight?.(height);
  }, [height, onHeight]);

  const room = (width ?? Infinity) - termPadding.label * 2;
  const isTooWide = frames.words !== undefined && frames.words.width > room;
  const type = isTooWide ? 'captionSm' : 'captionMd';
  return (
    <View {...box} style={[styles.box, { maxWidth: width }]}>
      <View {...hiddenFromReader} pointerEvents="none" style={styles.measured}>
        <View style={styles.room}>
          <View ref={inlineRef('words')}>
            {text.split(/\s+/).map((word, index) => (
              <AppText key={index} type="captionMd" numberOfLines={1}>
                {word}
              </AppText>
            ))}
          </View>
        </View>
      </View>
      <View ref={inlineRef('label')} style={styles.box}>
        {onPress ? (
          <TermToken
            label={text}
            onPress={onPress}
            type={type}
            textAlign="center"
            maxLines={LUCK_LABEL_LINES}
            hitSlop={hitSlop}
          />
        ) : (
          <ClippedLines type={type} lines={LUCK_LABEL_LINES} style={styles.plain}>
            <AppText type={type} color={colors.textSecondary} keepAll style={styles.centered}>
              {text}
            </AppText>
          </ClippedLines>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexShrink: 1 },
  // 보이지 않는 넓은 글이 스크롤 폭을 늘리지 않게 크기 없는 상자에 가둡니다.
  measured: { position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0 },
  room: { width: ROOM, alignItems: 'flex-start' },
  plain: { paddingHorizontal: termPadding.label },
  centered: { textAlign: 'center' },
});
