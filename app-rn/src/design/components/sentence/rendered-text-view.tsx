import type { Ref } from 'react';
import { type LayoutRectangle, StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import type { SheetPress } from '../../elements/open-ring';
import { clearHitSlop, verticalHitSlop } from '../../interaction/hit-slop';
import type { ViewHandle } from '../../interaction/ink-pressable';
import { useIsGlintShape } from '../../interaction/unlock-glint';
import { AppText } from '../../text/app-text';
import { WORD_JOINER } from '../../text/keep-all';
import { LineBox } from '../../text/line-box';
import type { LineStyle } from '../../text/line-metrics';
import { useInlineFrames } from '../../text/use-inline-frames';
import { useTheme } from '../../theme/theme';

import { evidenceHitSlop, EvidenceIcon, EvidenceLink, type EvidenceLinkProps } from './depth-link';
import { type SentencePiece, sentencePieces, type TermPiece } from './sentence-pieces';
import { TermChip, TermPressable } from './term-token';

import type { components } from '@/core/api/gen/schema';
import { useLanguage } from '@/core/l10n/messages-context';

/** 용어를 눌렀을 때 풀이 키를 받아 시트를 엽니다. */
export type TermPress = (term: string) => ReturnType<SheetPress>;

export interface RenderedTextViewProps extends LineStyle {
  /** server가 만든 문장. 고르거나 조사를 붙이지 않고 그대로 그립니다. */
  text: components['schemas']['RenderedText'];
  color?: string | undefined;
  /** 문장에 섞인 한자를 한자 글꼴로 그립니다(V134). */
  hanjaFallback?: boolean;
  /** 있으면 용어가 누를 수 있는 칩이 되고, 없으면 일반 글자입니다(V28). */
  onTerm?: TermPress | undefined;
  /** 문장 끝에 붙는 근거 진입점. 마지막 낱말과 함께 줄이 바뀝니다. */
  evidence?: EvidenceLinkProps | undefined;
  /** 글자를 읽지 않습니다. 바깥에서 같은 글을 이미 읽을 때 켭니다. 칩과 근거 진입점은 그대로 읽힙니다. */
  hidesTextFromReader?: boolean;
  /** 넘치면 말줄임합니다. */
  maxLines?: number | undefined;
}

/**
 * server가 만든 문장 하나.
 *
 * 글 안에는 칩의 모습만 두고, 누르고 읽는 자리는 그 위에 겹칩니다. iOS의 `Text`가 안쪽 요소를 스크린리더에
 * 내주지 않기 때문입니다. 스크린리더는 문장 전체를 한 번에 읽고, 이어서 용어를 버튼으로 읽습니다.
 */
export function RenderedTextView({
  text,
  type,
  size,
  color,
  hanjaFallback = false,
  onTerm,
  evidence,
  hidesTextFromReader = false,
  maxLines,
}: RenderedTextViewProps) {
  const language = useLanguage();
  const token = useTheme().type[type];
  const isShape = useIsGlintShape();
  const { frames, box, inlineRef } = useInlineFrames();
  const pieces = sentencePieces(text.segments, { language, showsTerms: onTerm !== undefined });
  if (pieces.length === 0) return null;

  const line = { type, size };
  const termFrames = pieces.map((_, index) => (onTerm ? frames[index] : undefined));
  const isTouchable = !isShape && (onTerm !== undefined || evidence !== undefined);
  return (
    <View {...box} collapsable={false}>
      <AppText
        type={type}
        hanjaFallback={hanjaFallback}
        keepAll
        accessibilityLabel={pieces.map(spokenOf).join('')}
        {...(size !== undefined && { size })}
        {...(color !== undefined && { color })}
        {...(maxLines !== undefined && { numberOfLines: maxLines })}
        {...(hidesTextFromReader && hiddenFromReader)}
      >
        {pieces.map((piece, index) =>
          piece.kind === 'text' ? (
            piece.text
          ) : (
            <LineBox key={index} {...line}>
              <TermInLine
                piece={piece}
                line={line}
                color={color}
                hanjaFallback={hanjaFallback}
                chipRef={inlineRef(String(index))}
              />
            </LineBox>
          ),
        )}
        {evidence && `\u00A0${WORD_JOINER}`}
        {evidence && (
          <LineBox key="evidence" {...line}>
            <View ref={inlineRef('evidence')} collapsable={false}>
              <EvidenceIcon besideFontSize={size ?? token.fontSize} />
            </View>
          </LineBox>
        )}
      </AppText>
      {isTouchable &&
        onTerm &&
        pieces.map((piece, index) => {
          if (piece.kind === 'text') return null;
          const frame = frames[index];
          return (
            <TermPressable
              key={index}
              spokenTerm={spokenOf(piece)}
              onPress={() => onTerm(piece.term)}
              height={frame?.height ?? 0}
              hitSlop={clearHitSlop(
                verticalHitSlop(frame?.height ?? 0),
                frame,
                termFrames.slice(0, index),
              )}
              style={over(frame)}
            />
          );
        })}
      {isTouchable && evidence && (
        <EvidenceLink
          {...evidence}
          style={over(frames.evidence)}
          hitSlop={clearHitSlop(evidenceHitSlop, frames.evidence, termFrames)}
        >
          {null}
        </EvidenceLink>
      )}
    </View>
  );
}

/** 용어 칩과 그 앞뒤에 붙은 글자. 폭이 모자라면 칩 안에서 줄을 바꿉니다. */
function TermInLine({
  piece: { before, label, after },
  line,
  color,
  hanjaFallback,
  chipRef,
}: {
  piece: TermPiece;
  line: LineStyle;
  color: string | undefined;
  hanjaFallback: boolean;
  chipRef: Ref<ViewHandle>;
}) {
  const glue = (text: string) =>
    text !== '' && (
      <AppText
        type={line.type}
        hanjaFallback={hanjaFallback}
        keepAll
        {...(line.size !== undefined && { size: line.size })}
        {...(color !== undefined && { color })}
      >
        {text}
      </AppText>
    );
  return (
    <>
      {glue(before)}
      <TermChip
        ref={chipRef}
        variant="inline"
        label={label}
        type={line.type}
        size={line.size}
        hanjaFallback={hanjaFallback}
      />
      {glue(after)}
    </>
  );
}

const spokenOf = (piece: SentencePiece): string =>
  piece.kind === 'text' ? piece.text : piece.before + piece.label + piece.after;

/** 재기 전이거나 줄 수에서 잘려 보이지 않는 요소는 누를 수 없습니다. */
function over(frame: LayoutRectangle | undefined) {
  if (!frame || frame.width === 0) return styles.unplaced;
  const { x, y, width, height } = frame;
  return [styles.over, { left: x, top: y, width, height }];
}

const styles = StyleSheet.create({
  over: { position: 'absolute' },
  unplaced: { position: 'absolute', width: 0, height: 0, pointerEvents: 'none' },
});
