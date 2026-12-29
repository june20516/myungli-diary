import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { License } from '@/core/licenses/license';
import { SettingsRow } from '@/design/components/action/settings-row';
import { ListDivider } from '@/design/elements/surfaces';
import { useTheme } from '@/design/theme/theme';
import { radii, space } from '@/design/tokens/gen/tokens';

/** 오픈소스 라이선스 목록(A200). 줄이 백 개가 넘어 보이는 것만 그립니다. */
export function LicenseList({
  licenses,
  onOpen,
}: {
  licenses: readonly License[];
  onOpen: (license: License) => void;
}) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <FlatList
      testID="licenses.list"
      data={licenses}
      keyExtractor={({ name }) => name}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.list, { paddingBottom: space.s24 + bottom }]}
      renderItem={({ item, index }) => (
        <View
          style={[
            { backgroundColor: colors.bgSheet },
            styles.row,
            index === 0 && styles.first,
            index === licenses.length - 1 && styles.last,
          ]}
        >
          {index > 0 && <ListDivider />}
          <SettingsRow
            variant="navigate"
            label={item.name}
            onPress={() => {
              onOpen(item);
            }}
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.s20, paddingTop: space.s8 },
  row: { overflow: 'hidden' },
  first: { borderTopLeftRadius: radii.md, borderTopRightRadius: radii.md },
  last: { borderBottomLeftRadius: radii.md, borderBottomRightRadius: radii.md },
});
