import { Children, createContext, isValidElement, type ReactNode, use, useMemo } from 'react';
import { type StyleProp, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { type Theme, useTheme } from '../theme/theme';
import type { TypeTokens } from '../tokens/gen/tokens';

import { fontNameOf, type FontWeight } from './font-name';
import { splitFontRuns } from './font-runs';
import { bundledFonts } from './gen/bundled-fonts';
import { applyKeepAll, WORD_JOINER } from './keep-all';
import { LineBox } from './line-box';
import { fontOf, type Leading, type LineMetrics, lineMetricsOf } from './line-metrics';
import { type ScalesWithText, useTextScaler } from './text-scale';

import type { AppLanguage } from '@/core/l10n/messages';
import { useLanguage } from '@/core/l10n/messages-context';

export interface AppTextProps extends Omit<
  TextProps,
  'style' | 'allowFontScaling' | 'maxFontSizeMultiplier'
> {
  /** 글자 토큰. */
  type: keyof TypeTokens;
  color?: string;
  /** 토큰과 다른 글자 크기. 줄 높이는 토큰의 비율을 지킵니다. */
  size?: number;
  /** 토큰과 다른 굵기. `style`로는 바꿀 수 없습니다. */
  weight?: FontWeight;
  /** 한자를 한자 글꼴로 그립니다. 명세가 `fontFallback: {font.family.hanja}`를 정한 자리에만 씁니다. */
  hanjaFallback?: boolean;
  /** 한국어를 어절 단위로만 줄바꿈합니다. */
  keepAll?: boolean;
  /** 기기 글자 설정을 따를지. */
  scalesWithText?: ScalesWithText;
  /** 줄 높이에서 남는 몫을 나누는 방법. */
  leading?: Leading;
  /** 자리(`top` 등)는 글자의 세로 위치를 맞추는 데 쓰므로 감싼 `View`에 줍니다. */
  style?: StyleProp<
    Omit<
      TextStyle,
      'fontFamily' | 'fontSize' | 'fontWeight' | 'lineHeight' | 'position' | 'top' | 'bottom'
    >
  >;
}

/**
 * 디자인 토큰으로 그리는 글.
 *
 * RN은 대체 글꼴 목록을 받지 않으므로, 글꼴에 없는 글자 구간만 다음 글꼴의 `Text`로 감쌉니다. 안에 넣은 다른
 * 요소는 그대로 둡니다.
 *
 * 크기와 줄 높이는 기기 글자 설정을 직접 곱해 줍니다. RN의 배율은 자간까지 키우고 원래 앱과 값이 다릅니다.
 */
export function AppText({
  type,
  color,
  size,
  weight,
  hanjaFallback = false,
  keepAll = false,
  scalesWithText = true,
  leading,
  style,
  children,
  accessibilityLabel,
  ...props
}: AppTextProps) {
  const theme = useTheme();
  const language = useLanguage();
  const token = theme.type[type];
  const line = lineMetricsOf(
    fontOf(token),
    token,
    useTextScaler(scalesWithText)(size ?? token.fontSize),
    leading,
  );
  const fontWeight = weight ?? token.fontWeight;
  const families = useMemo(
    () => familiesOf(theme, token.fontFamily, hanjaFallback),
    [theme, token.fontFamily, hanjaFallback],
  );
  const letterSpacing = StyleSheet.flatten(style)?.letterSpacing ?? token.letterSpacing;

  const source = textOf(children);
  const run = useMemo(
    () => ({ families, weight: fontWeight, isSpaced: letterSpacing !== 0, keepAll }),
    [families, fontWeight, letterSpacing, keepAll],
  );

  return (
    <Text
      // 줄바꿈 자리를 Flutter와 같게 앞에서부터 채웁니다.
      textBreakStrategy="simple"
      // 결합자를 넣은 글은 읽는 이름에 원문을 줍니다.
      accessibilityLabel={accessibilityLabel ?? (keepAll ? source : undefined)}
      {...props}
      allowFontScaling={false}
      style={[
        styles.base,
        drawingRoom(line, source === undefined),
        {
          fontFamily: nativeFontOf(families[0] ?? token.fontFamily, fontWeight),
          fontSize: line.fontSize,
          letterSpacing: token.letterSpacing,
          lineHeight: line.height,
          top: line.shift,
          color: color ?? theme.colors.textPrimary,
          ...(token.fontVariant && { fontVariant: token.fontVariant }),
        },
        style,
      ]}
    >
      <RunContext value={run}>
        {source === undefined
          ? Children.map(keepLineHeight(children), (child) =>
              typeof child === 'string' || typeof child === 'number' ? (
                <Runs text={String(child)} />
              ) : (
                child
              ),
            )
          : drawRuns(source, run, language)}
      </RunContext>
    </Text>
  );
}

/**
 * 자리만 차지하는 글자의 색. `transparent`(값 0)는 RN Android가 색을 정하지 않은 것으로 보아 글자가 보입니다.
 */
export const INVISIBLE_TEXT = 'rgba(255, 255, 255, 0)';

/** 한 글 안에서 색만 다른 조각. 글꼴과 굵기, 줄바꿈 규칙은 둘러싼 `AppText`를 따릅니다. */
export function TextSpan({ color, children }: { color: string; children: string }) {
  return (
    <Text allowFontScaling={false} style={{ color }}>
      <Runs text={children} />
    </Text>
  );
}

/** 둘러싼 `AppText`가 정한, 글을 글꼴 구간으로 그리는 방법. */
interface RunStyle {
  readonly families: readonly string[];
  readonly weight: FontWeight;
  /** 자간이 있는지. */
  readonly isSpaced: boolean;
  readonly keepAll: boolean;
}

const RunContext = createContext<RunStyle | null>(null);

function Runs({ text }: { text: string }) {
  const run = use(RunContext);
  const language = useLanguage();
  if (run === null) throw new Error('AppText 안에서 써야 합니다');
  return drawRuns(text, run, language);
}

function drawRuns(
  text: string,
  { families, weight, isSpaced, keepAll }: RunStyle,
  language: AppLanguage,
): ReactNode {
  const shown = keepAll ? applyKeepAll(language, text) : text;
  return splitFontRuns(shown, families).map(({ family, text: run }, index) => {
    const content = isSpaced ? withoutJoinerSpacing(run) : run;
    return family === families[0] ? (
      content
    ) : (
      <Text
        key={index}
        allowFontScaling={false}
        style={{ fontFamily: nativeFontOf(family, weight) }}
      >
        {content}
      </Text>
    );
  });
}

/**
 * 글 상자 밖으로 나가는 그림이 잘리지 않게 넓힐 자리. 줄 높이가 글자보다 낮은 토큰(`hanjaPillar`)의 획과, 글을
 * 내린 만큼 어긋나는 글 안의 요소(`LineBox`)가 밖으로 나갑니다. 안쪽 여백만큼 바깥 여백을 빼므로 배치는 그대로입니다.
 */
function drawingRoom(
  { fontSize, height, shift }: LineMetrics,
  hasElements: boolean,
): TextStyle | undefined {
  const forGlyphs = (fontSize * 1.3 - height) / 2;
  const forElements = hasElements ? Math.abs(shift) : 0;
  const room = Math.ceil(Math.max(0, forGlyphs, forElements));
  return room === 0 ? undefined : { paddingVertical: room, marginVertical: -room };
}

/**
 * 요소(`LineBox`)로 시작하는 글 앞에 폭이 없는 글자를 둡니다. iOS는 문단 전체에 첫 글자의 줄 높이를 쓰는데, RN은 요소
 * 자리에 줄 높이를 주지 않아 글 전체가 줄 높이를 잃습니다.
 */
function keepLineHeight(children: ReactNode): ReactNode[] {
  const parts = Children.toArray(children);
  const [first] = parts;
  return isValidElement(first) && first.type === LineBox ? [WORD_JOINER, ...parts] : parts;
}

/** 글자만 있으면 이은 글, 다른 요소가 섞였으면 undefined입니다. */
function textOf(children: ReactNode): string | undefined {
  const parts = Children.toArray(children);
  const isPlain = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return isPlain ? parts.join('') : undefined;
}

/** 이 글자 토큰이 차례로 쓰는 글꼴. */
function familiesOf(
  { fontFamilies: { sentence, ui, hanja } }: Theme,
  fontFamily: string,
  hanjaFallback: boolean,
): readonly string[] {
  const [primary = '', ...rest] = [ui, sentence, hanja].find(([first]) => first === fontFamily) ?? [
    fontFamily,
  ];
  return hanjaFallback ? [primary, ...hanja, ...rest] : [primary, ...rest];
}

/** 그 굵기가 없는 글꼴은 가진 것 중 가장 가까운 굵기로 그립니다. */
function nativeFontOf(family: string, weight: FontWeight): string {
  const distance = (candidate: FontWeight) => Math.abs(Number(candidate) - Number(weight));
  const nearest = (bundledFonts[family]?.weights ?? [weight]).reduce((best, candidate) =>
    distance(candidate) < distance(best) ? candidate : best,
  );
  return fontNameOf(family, nearest);
}

/** 자간은 폭이 없는 결합자에도 붙어 어절이 넓어집니다. 결합자만 자간을 뺍니다. */
function withoutJoinerSpacing(text: string): ReactNode {
  if (!text.includes(WORD_JOINER)) return text;
  return text.split(WORD_JOINER).flatMap((part, index) =>
    index === 0
      ? [part]
      : [
          <Text key={index} allowFontScaling={false} style={styles.joiner}>
            {WORD_JOINER}
          </Text>,
          part,
        ],
  );
}

const styles = StyleSheet.create({
  // Android가 글줄 위아래에 더하는 여백을 없애 Flutter와 줄 높이를 맞춥니다.
  base: { includeFontPadding: false },
  joiner: { letterSpacing: 0 },
});
