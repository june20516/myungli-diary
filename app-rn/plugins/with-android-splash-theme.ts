import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import {
  AndroidConfig,
  type ConfigPlugin,
  withAndroidStyles,
  withDangerousMod,
} from 'expo/config-plugins';

/** `expo-splash-screen`이 만드는 색. 라이트와 다크 값이 따로 있습니다. */
const BACKGROUND = '@color/splashscreen_background';
const LIGHT_BARS = 'splash_light_bars';

/**
 * 스플래시 앞뒤에 다른 색이 번쩍이지 않게 합니다(V150). 스플래시의 시스템 바는 바탕과 같은 색에 라이트에서 어두운
 * 아이콘이고, 스플래시 뒤의 창 바탕도 같은 색입니다. `expo-splash-screen`에는 이 설정이 없습니다.
 */
export const withAndroidSplashTheme: ConfigPlugin = (config) =>
  withAndroidStyles(withLightBars(config), (mod) => {
    mod.modResults = colorSplashTheme(mod.modResults);
    return mod;
  });

type Styles = Parameters<typeof AndroidConfig.Styles.assignStylesValue>[0];

export function colorSplashTheme(styles: Styles): Styles {
  const splash = { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' };
  const app = AndroidConfig.Styles.getAppThemeGroup();
  const values = [
    { parent: splash, name: 'android:statusBarColor', value: BACKGROUND },
    { parent: splash, name: 'android:navigationBarColor', value: BACKGROUND },
    { parent: splash, name: 'android:windowLightStatusBar', value: `@bool/${LIGHT_BARS}` },
    {
      parent: splash,
      name: 'android:windowLightNavigationBar',
      value: `@bool/${LIGHT_BARS}`,
      targetApi: '27',
    },
    { parent: app, name: 'android:windowBackground', value: BACKGROUND },
  ];
  return values.reduce(
    (xml, value) => AndroidConfig.Styles.assignStylesValue(xml, { add: true, ...value }),
    styles,
  );
}

const withLightBars: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'android',
    async (mod) => {
      const resources = join(mod.modRequest.platformProjectRoot, 'app/src/main/res');
      await writeBool(join(resources, 'values'), true);
      await writeBool(join(resources, 'values-night'), false);
      return mod;
    },
  ]);

async function writeBool(folder: string, value: boolean): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(
    join(folder, 'splash.xml'),
    `<resources>\n  <bool name="${LIGHT_BARS}">${String(value)}</bool>\n</resources>\n`,
  );
}
