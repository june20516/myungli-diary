import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { icons } from '../../elements/icons';
import { StampedSeal } from '../../elements/stamped-seal';
import { FocusRing } from '../../interaction/focus-ring';
import { haptics } from '../../interaction/haptics';
import { MIN_TARGET } from '../../interaction/hit-slop';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';

const { heart: Heart } = icons;
const HEART_SIZE = 22;

/**
 * 문장 반응(좋아요, `reaction-button`). 켜면 낙관이 찍히고 끄면 번지며 지워집니다. 총운 문장 아래 오른쪽 끝에
 * 홀로 둡니다(D57). 켜짐은 부르는 쪽이 갖고, 누르면 응답을 기다리지 않고 바꿉니다.
 */
export function ReactionButton({
  isOn,
  onChange,
  label,
}: {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** 스크린리더 이름. 켜짐은 상태로 따로 읽습니다. */
  label: string;
}) {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  return (
    <Pressable
      testID="today.reaction.label"
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: isOn }}
      onFocus={() => {
        setIsFocused(true);
      }}
      onBlur={() => {
        setIsFocused(false);
      }}
      onPress={() => {
        // 끌 때는 울리지 않습니다.
        if (!isOn) haptics.light();
        onChange(!isOn);
      }}
      style={styles.target}
    >
      {!isOn && (
        <View {...hiddenFromReader} testID="reaction-heart" style={styles.heart}>
          <Heart size="100%" weight="light" color={colors.textSecondary} />
        </View>
      )}
      <StampedSeal isStamped={isOn} style={styles.layer} testID="reaction-seal">
        <View style={styles.heart}>
          <Heart size="100%" weight="regular" color={colors.actionOnPrimary} />
        </View>
      </StampedSeal>
      {/* 키보드나 스위치의 초점. */}
      <FocusRing testID="reaction-focus-ring" isFocused={isFocused} borderRadius={MIN_TARGET / 2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    width: MIN_TARGET,
    height: MIN_TARGET,
    marginTop: space.s8,
  },
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  heart: { width: HEART_SIZE, height: HEART_SIZE },
});
