import type { StoryObj } from '@storybook/react-native';
import { type ReactElement, useEffect, useState } from 'react';
import { Appearance, Linking, StyleSheet, View } from 'react-native';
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

/** 그림 번호를 고르는 링크. 예: `exp+myungli-diary://capture/12` */
const CAPTURE_LINK = /:\/\/capture\/(\d+)$/;

/**
 * Flutter 기준 그림과 견줄 그림을 찍는 화면. 링크로 받은 번호의 이야기를 띄우고, 뜬 번호를 `capture.<번호>`로
 * 알립니다.
 */
export function Capture() {
  const [selected, setSelected] = useState(0);
  const shot = shots.find(({ number }) => number === selected);
  const scheme = shot?.scheme ?? 'light';
  useEffect(() => {
    Appearance.setColorScheme(scheme);
  }, [scheme]);
  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const number = CAPTURE_LINK.exec(url)?.[1];
      if (number !== undefined) setSelected(Number(number));
    });
    return () => {
      subscription.remove();
    };
  }, []);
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
      <View
        accessible
        pointerEvents="none"
        testID={`capture.${String(number)}`}
        accessibilityLabel={`capture ${String(number)}`}
        style={styles.marker}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  marker: { position: 'absolute', left: 0, bottom: 0, width: 64, height: 64 },
});
