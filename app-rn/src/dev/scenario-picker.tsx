import { registerDevMenuItems } from 'expo-dev-client';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Modal, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { readScenarios } from './fake-session';

import type { ReadFixture } from '@/core/api/fake/fixtures';

/** 자동화가 시나리오를 고르는 링크. 예: `exp+myungli-diary://scenario/member` */
const SCENARIO_LINK = /:\/\/scenario\/([\w-]+)$/;

/** 개발 메뉴의 항목이나 링크로 시나리오를 바꿉니다. */
export function ScenarioPicker({
  currentId,
  readFixture,
  onSelect,
}: {
  currentId: string;
  readFixture: ReadFixture;
  onSelect: (scenarioId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const scenarios = useMemo(() => readScenarios(readFixture), [readFixture]);
  const close = () => {
    setIsOpen(false);
  };

  useEffect(() => {
    void registerDevMenuItems([
      {
        name: '시나리오 바꾸기',
        shouldCollapse: true,
        callback: () => {
          setIsOpen(true);
        },
      },
    ]);
  }, []);

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const scenarioId = SCENARIO_LINK.exec(url)?.[1];
      if (scenarioId !== undefined) onSelect(scenarioId);
    });
    return () => {
      subscription.remove();
    };
  }, [onSelect]);

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={close}>
      <SafeAreaView testID="scenario-picker" style={styles.list}>
        <Text style={styles.title}>시나리오를 바꾸고 다시 시작</Text>
        <FlatList
          data={scenarios}
          keyExtractor={({ id }) => id}
          renderItem={({ item: { id, today, timezone } }) => (
            <Pressable
              testID={`scenario-${id}`}
              accessibilityState={{ selected: id === currentId }}
              style={styles.row}
              onPress={() => {
                close();
                onSelect(id);
              }}
            >
              <Text style={id === currentId && styles.current}>{id}</Text>
              <Text style={styles.detail}>{`${today} ${timezone}`}</Text>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: 'white' },
  title: { padding: 16, fontSize: 16, fontWeight: 'bold' },
  row: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  current: { fontWeight: 'bold' },
  detail: { fontSize: 12, color: 'gray' },
});
