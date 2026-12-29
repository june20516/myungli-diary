import { useTheme } from '../theme/theme';

import { FilledIcon, iconSizeBeside } from './app-icon';

/** 하루의 낮과 밤. */
export type TimeOfDay = 'day' | 'night';

/** 낮과 밤을 나타내는 채운 해와 달(`icon.weights.timeOfDay`). 꾸밈이라 읽지 않습니다. */
export function TimeOfDayIcon({
  period,
  scalesWithText = false,
}: {
  period: TimeOfDay;
  scalesWithText?: boolean;
}) {
  const { colors, type } = useTheme();
  return (
    <FilledIcon
      name={period === 'day' ? 'sun' : 'moon'}
      size={iconSizeBeside(type.labelMd.fontSize)}
      color={period === 'day' ? colors.timeDay : colors.timeNight}
      scalesWithText={scalesWithText}
    />
  );
}
