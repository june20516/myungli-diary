import type { StoryObj } from '@storybook/react-native';
import { type ReactElement, useEffect, useState } from 'react';
import { Appearance, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import cases from '../tool/baseline/widgetbook-cases.json';

import { Catalog } from './preview';
import { widgetbookSlugOf } from './story';

type StoryFile = { default: { title: string } } & Record<string, StoryObj>;

const files = require.context('./stories', true, /\.stories\.tsx$/);

const stories = new Map(
  files.keys().flatMap((key) => {
    const { default: meta, ...exports } = files<StoryFile>(key);
    return Object.values(exports).map(
      ({ name = '', render }) =>
        [widgetbookSlugOf(`${meta.title}/${name}`), render as () => ReactElement] as const,
    );
  }),
);

/** 찍을 그림. 번호는 Flutter 기준 그림의 이름과 같습니다. */
const shots = (['light', 'dark'] as const).flatMap((scheme, round) =>
  cases.flatMap((path, index) => {
    const Story = stories.get(path);
    return Story ? [{ number: round * cases.length + index, scheme, Story }] : [];
  }),
);

/**
 * Flutter 기준 그림과 견줄 그림을 찍는 화면. 이야기를 하나씩 띄우고, 왼쪽 아래 투명 칸을 누르면 다음으로 갑니다.
 * 지금 차례는 `capture.<번호>`로 알립니다.
 */
export function Capture() {
  const [position, setPosition] = useState(0);
  const shot = shots[position % shots.length];
  const scheme = shot?.scheme ?? 'light';
  useEffect(() => {
    Appearance.setColorScheme(scheme);
  }, [scheme]);
  if (!shot) return null;
  const { number, Story } = shot;
  return (
    <View style={styles.screen}>
      <SafeAreaProvider>
        <SafeAreaView edges={['top']} style={styles.screen}>
          <Catalog key={number}>
            <Story />
          </Catalog>
        </SafeAreaView>
      </SafeAreaProvider>
      <Pressable
        testID={`capture.${String(number)}`}
        accessibilityLabel={`capture ${String(number)}`}
        style={styles.next}
        onPress={() => {
          setPosition(position + 1);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  next: { position: 'absolute', left: 0, bottom: 0, width: 64, height: 64 },
});
