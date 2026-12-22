import { View } from 'react-native';

import { Breathing } from '../../elements/breathing';

/** 처리 중 점의 개수, 지름, 사이. */
export const breathingDots = { count: 3, size: 6, gap: 6 } as const;

/** 처리 중에 버튼 글자 자리를 대신하는 점(`loading.breathe`). 스피너는 쓰지 않습니다. */
export function BreathingDots({
  color,
  size = breathingDots.size,
  gap = breathingDots.gap,
}: {
  color: string;
  size?: number;
  gap?: number;
}) {
  return (
    <View testID="breathing-dots" style={{ flexDirection: 'row', gap }}>
      {Array.from({ length: breathingDots.count }, (_, index) => (
        <Breathing
          key={index}
          index={index}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }}
        />
      ))}
    </View>
  );
}
