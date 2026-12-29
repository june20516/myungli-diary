import { registerDevMenuItems } from 'expo-dev-client';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export interface ScenarioChoice {
  readonly id: string;
  readonly detail: string;
}

/** Expo 개발 메뉴의 항목으로 여는 시나리오 목록. */
export function ScenarioPicker({
  currentId,
  scenarios,
  onSelect,
}: {
  currentId: string;
  scenarios: readonly ScenarioChoice[];
  onSelect: (scenarioId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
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

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={close}>
      <SafeAreaView testID="scenario-picker" style={styles.list}>
        <Text style={styles.title}>시나리오를 바꾸고 다시 시작</Text>
        <FlatList
          data={scenarios}
          keyExtractor={({ id }) => id}
          renderItem={({ item: { id, detail } }) => (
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
              <Text style={styles.detail}>{detail}</Text>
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
