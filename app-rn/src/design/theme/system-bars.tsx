import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';

import { useTheme } from './theme';

/** 상태 줄과 Android 내비게이션 바의 아이콘을 라이트에서 어둡게, 다크에서 밝게 둡니다(AQ7-DS2). */
export function SystemBars() {
  const style = useTheme().scheme === 'dark' ? 'light' : 'dark';
  return (
    <>
      <StatusBar style={style} />
      <NavigationBar style={style} />
    </>
  );
}
