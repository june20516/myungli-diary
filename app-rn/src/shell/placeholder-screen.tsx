import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { findScreen, pathOf, type ScreenId } from '@/core/ia/ia';
import { type SheetRequest, useSheets } from '@/design/components/frame/sheet-host';
import { SheetScrollView } from '@/design/components/frame/sheet-scroll-view';
import { AppText } from '@/design/text/app-text';
import { useTheme } from '@/design/theme/theme';
import { space } from '@/design/tokens/gen/tokens';

/** 아직 옮기지 않은 화면의 자리. 화면 id와, IA에서 갈 수 있는 화면들을 여는 버튼을 보입니다. */
export function PlaceholderScreen({ id }: { id: ScreenId }) {
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      testID={id}
      style={{ backgroundColor: colors.bgBase }}
      contentContainerStyle={[styles.content, { paddingTop: top, paddingBottom: bottom }]}
    >
      <Exits id={id} />
    </ScrollView>
  );
}

function Exits({ id }: { id: ScreenId }) {
  const { colors } = useTheme();
  const open = useOpenExit();
  return (
    <>
      <AppText type="sentenceBody">{id}</AppText>
      {[...new Set(findScreen(id)?.exits)].filter(isOpenable).map((exit) => (
        <Pressable
          key={exit}
          testID={`${id}.exit.${exit}`}
          style={[styles.exit, { borderColor: colors.line }]}
          onPress={() => {
            open(exit);
          }}
        >
          <AppText type="sentenceBody">{exit}</AppText>
        </Pressable>
      ))}
    </>
  );
}

const isOpenable = (id: string): id is ScreenId =>
  findScreen(id) !== undefined && findScreen(id)?.presentation !== 'system';

function useOpenExit(): (id: ScreenId) => void {
  const router = useRouter();
  const sheets = useSheets();
  return (id) => {
    const presentation = findScreen(id)?.presentation;
    if (presentation !== 'half-sheet' && presentation !== 'full-sheet') {
      router.push(pathOf(id));
      return;
    }
    void sheets.open(placeholderSheet(id));
  };
}

/** 아직 옮기지 않은 시트의 자리. */
export const placeholderSheet = (id: ScreenId): SheetRequest<void> => ({
  size: findScreen(id)?.presentation === 'half-sheet' ? 'half' : 'full',
  label: id,
  screenId: id,
  content: () => (
    <SheetScrollView>
      <Exits id={id} />
    </SheetScrollView>
  ),
});

const styles = StyleSheet.create({
  content: { padding: space.s20, gap: space.s12 },
  exit: { padding: space.s12, borderWidth: 1 },
});
