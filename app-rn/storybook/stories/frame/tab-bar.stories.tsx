import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { story } from '../../story';

import { OverStripes } from './over-stripes';

import { FrameSurface } from '@/design/components/frame/frame-surface';
import { type Tab, TabBar } from '@/design/components/frame/tab-bar';
import { MotionPrefsOverride } from '@/design/interaction/motion-prefs';
import { AppText } from '@/design/text/app-text';

export default { title: '화면 틀/tab-bar' };

function Tabs({ initial }: { initial: Tab }) {
  const [selected, setSelected] = useState(initial);
  const { bottom } = useSafeAreaInsets();
  const [reselected, setReselected] = useState(0);
  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      <OverStripes>
        <FrameSurface style={{ paddingBottom: bottom }}>
          <TabBar
            selected={selected}
            onSelect={setSelected}
            onReselect={() => {
              setReselected(reselected + 1);
            }}
          />
        </FrameSurface>
      </OverStripes>
      <AppText type="bodyUi">{`맨 위로 ${String(reselected)}번`}</AppText>
    </View>
  );
}

export const Selecting = story('선택 · 다시 누르면 맨 위로', () => <Tabs initial="today" />);

export const Opaque = story('투명도 줄이기', () => (
  <MotionPrefsOverride prefs={{ reduceTransparency: true }}>
    <Tabs initial="diary" />
  </MotionPrefsOverride>
));
