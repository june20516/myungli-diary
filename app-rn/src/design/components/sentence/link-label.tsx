import { View } from 'react-native';

import { icons } from '../../elements/icons';
import { AppText } from '../../text/app-text';
import { WORD_JOINER } from '../../text/keep-all';
import { LineBox } from '../../text/line-box';
import { type LineStyle, useLineMetrics } from '../../text/line-metrics';

/** 링크 이름과 화살표 사이(V29). */
export const LINK_CARET_GAP = 2;

/** 화살표 상자가 기준선 아래로 내려가는 몫. 원래 아이콘 글꼴의 글자 상자와 같습니다. */
const CARET_DESCENT = 1 / 16;

const { caretRight: CaretRight } = icons;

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
  const { fontSize, belowBaseline } = useLineMetrics({ type, size });
  return (
    <AppText type={type} color={color} style={{ textAlign }} {...(size !== undefined && { size })}>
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
          {/* 원래 앱의 화살표는 아이콘 글꼴의 글자라, 링크 글자의 굵기를 함께 입어 `bold`만큼 두껍습니다. */}
          <CaretRight size="100%" weight="bold" color={color} />
        </View>
      </LineBox>
    </AppText>
  );
}
