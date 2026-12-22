import { useWindowDimensions, View } from 'react-native';

import type { FontWeight } from '../text/font-name';
import { useTheme } from '../theme/theme';
import { iconSizes } from '../tokens/gen/tokens';

import { hiddenFromReader } from './hidden-from-reader';
import type { IconName } from './icon-names';
import { icons } from './icons';

export type IconSize = (typeof iconSizes)[keyof typeof iconSizes];

/** 글자 옆 아이콘의 크기(`icon.adjacentText`). `fontSize`는 기기 글자 배율을 곱하기 전 크기입니다. */
export function iconSizeBeside(fontSize: number): IconSize {
  if (fontSize <= 14) return iconSizes.s16;
  if (fontSize <= 18) return iconSizes.s20;
  if (fontSize <= 22) return iconSizes.s24;
  return iconSizes.s28;
}

/** 글자 옆 아이콘의 굵기(`icon.adjacentTextWeight`). */
export const iconWeightBeside = (weight: FontWeight): 'light' | 'regular' =>
  Number(weight) >= 600 ? 'regular' : 'light';

export interface AppIconProps {
  name: IconName;
  size?: IconSize;
  /** 평소와 미선택은 `light`, 선택은 `regular`입니다. */
  weight?: 'light' | 'regular';
  /** 없으면 본문색입니다. */
  color?: string;
  /**
   * 기기 글자 배율을 크기에 곱합니다. 글자 옆 아이콘만 켭니다. 수를 주면 배율이 그 값에서 멈춥니다. 탭 바, 위
   * 막대, 목록 줄 앞, 빈 화면의 아이콘은 배율을 따르지 않습니다.
   */
  scalesWithText?: boolean | { max: number };
  /** 스크린리더 이름. 없으면 꾸밈이라 읽지 않습니다. */
  accessibilityLabel?: string;
  testID?: string;
}

export const AppIcon = (props: AppIconProps) => <Glyph {...props} />;

/**
 * 채운 아이콘. 경고 표시(`mark.caution`), 낮과 밤 표시(`icon.weights.timeOfDay`), 구매 내역의 사용 중 표시에만
 * 씁니다.
 */
export const FilledIcon = ({
  name,
  ...props
}: Omit<AppIconProps, 'name' | 'weight'> & {
  name: 'warningCircle' | 'sun' | 'moon' | 'sealCheck';
}) => <Glyph {...props} name={name} weight="fill" />;

function Glyph({
  name,
  size = iconSizes.s24,
  weight = 'light',
  color,
  scalesWithText = false,
  accessibilityLabel,
  testID,
}: Omit<AppIconProps, 'weight'> & { weight?: 'light' | 'regular' | 'fill' }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const max = typeof scalesWithText === 'object' ? scalesWithText.max : Infinity;
  const scale = scalesWithText ? Math.min(fontScale, max) : 1;
  const Icon = icons[name];
  const drawn = size * scale;
  return (
    <View
      testID={testID ?? `icon-${name}-${weight}`}
      style={{ width: drawn, height: drawn }}
      {...(accessibilityLabel === undefined
        ? hiddenFromReader
        : { accessible: true, accessibilityRole: 'image', accessibilityLabel })}
    >
      {/* 숫자를 주면 소수가 버려져 작아집니다(`Vector`와 같은 이유). */}
      <Icon size="100%" weight={weight} color={color ?? colors.textPrimary} />
    </View>
  );
}
