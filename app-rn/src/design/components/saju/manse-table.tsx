import { type ComponentProps, Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { OHAENG_TEXT_SCALE_MAX } from '../../elements/ohaeng';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { AppText, TextSpan } from '../../text/app-text';
import { TextScaleLimit } from '../../text/text-scale';
import { useTheme } from '../../theme/theme';
import { radii, space } from '../../tokens/gen/tokens';

import { BandTable, BandTableSkeleton } from './band-table';

/** 만세력 표의 치수(`manse-table`). */
export const manseTable = { basisGap: space.s12, basisSkeletonWidth: '50%' } as const;

/** 만세력(`manse-table`, V89): 일간 기준 줄과 띠 표. */
export function ManseTable({
  basis,
  basisGlyph,
  ...table
}: {
  /** 기준 줄("내 일간 庚(경금) 기준"). */
  basis: string;
  /** 기준 줄에서 한자 글꼴로 그릴 일간. */
  basisGlyph: string;
} & ComponentProps<typeof BandTable>) {
  const { colors } = useTheme();
  return (
    <View style={styles.box}>
      <TextScaleLimit max={OHAENG_TEXT_SCALE_MAX}>
        <AppText type="captionLg" color={colors.textSecondary} accessibilityLabel={basis}>
          {basis.split(basisGlyph).map((part, index) => (
            <Fragment key={index}>
              {index > 0 && <TextSpan isHanja>{basisGlyph}</TextSpan>}
              <TextSpan>{part}</TextSpan>
            </Fragment>
          ))}
        </AppText>
      </TextScaleLimit>
      <BandTable {...table} />
    </View>
  );
}

export const ManseTableSkeleton = () => (
  <View style={styles.box}>
    <SkeletonBone width={manseTable.basisSkeletonWidth} borderRadius={radii.xs} />
    <BandTableSkeleton />
  </View>
);

const styles = StyleSheet.create({ box: { gap: manseTable.basisGap } });
