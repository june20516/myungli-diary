import { View } from 'react-native';

import { icons } from '../../elements/icons';
import { AppText } from '../../text/app-text';
import { useBoldText } from '../../text/bold-text';
import type { FontWeight } from '../../text/font-name';
import { WORD_JOINER } from '../../text/keep-all';
import { LineBox } from '../../text/line-box';
import { type LineMetrics, type LineStyle, useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';

/** 링크 이름과 화살표 사이(V29). */
export const LINK_CARET_GAP = 2;

/** 화살표 상자가 기준선 아래로 내려가는 몫. 원래 아이콘 글꼴의 글자 상자와 같습니다. */
const CARET_DESCENT = 1 / 16;

/**
 * 화살표가 줄을 키우는 높이. 원래 앱의 화살표는 아이콘 글꼴의 글자라, 같은 줄 높이에서도 글자보다 위로 더
 * 올라가 줄이 그만큼 높아집니다(기본 크기에서 1).
 */
export function caretRiseOf({ fontSize, height, exactHeight, belowBaseline }: LineMetrics): number {
  const caretAbove = (1 - CARET_DESCENT) * fontSize + (exactHeight - fontSize) / 2;
  return Math.max(0, Math.round(caretAbove) - (height - belowBaseline));
}

const { caretRight: CaretRight } = icons;

/**
 * 화살표의 굵기. 원래 앱의 화살표는 아이콘 글꼴의 글자라, 링크 글자가 600부터는 굵은 모습을 함께 입습니다.
 */
export const caretWeightOf = (weight: FontWeight): 'regular' | 'bold' =>
  Number(weight) >= 600 ? 'bold' : 'regular';

/**
 * 글자 링크의 이름과 끝 화살표(V29). 줄이 바뀌면 화살표는 마지막 낱말과 함께 넘어갑니다. 읽는 이름은 감싸는
 * 누름 자리가 줍니다.
 */
export function LinkLabel({
  label,
  color,
  type = 'labelLg',
  size,
  textAlign,
}: Partial<LineStyle> & {
  label: string;
  color: string;
  textAlign?: 'left' | 'center' | 'right';
}) {
  const { type: types } = useTheme();
  const weight = useBoldText() ? '700' : types[type].fontWeight;
  const metrics = useLineMetrics({ type, size });
  const { fontSize, belowBaseline } = metrics;
  return (
    <AppText
      type={type}
      color={color}
      style={{ textAlign, paddingTop: caretRiseOf(metrics) }}
      {...(size !== undefined && { size })}
    >
      {label + WORD_JOINER}
      <LineBox type={type} size={size}>
        <View
          style={{
            alignSelf: 'flex-end',
            width: fontSize,
            height: fontSize,
            marginLeft: LINK_CARET_GAP,
            marginBottom: belowBaseline - fontSize * CARET_DESCENT,
          }}
        >
          <CaretRight size="100%" weight={caretWeightOf(weight)} color={color} />
        </View>
      </LineBox>
    </AppText>
  );
}
