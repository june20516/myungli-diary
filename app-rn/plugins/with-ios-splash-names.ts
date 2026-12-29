import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { type ConfigPlugin, IOSConfig, withFinalizedMod } from 'expo/config-plugins';

/** `expo-splash-screen`이 짓는 애셋 이름과, 같은 애셋의 Flutter 앱 이름. */
const FLUTTER_NAMES = [
  { name: 'SplashScreenLogo', flutterName: 'SplashMark', kind: 'imageset' },
  { name: 'SplashScreenBackground', flutterName: 'SplashBackground', kind: 'colorset' },
] as const;

/**
 * iOS 시작 화면의 애셋 이름을 Flutter 앱과 같게 합니다.
 *
 * Flutter 앱 위에 업데이트하면, 그 앱에 없던 이름의 애셋은 시작 화면에서 비어 보이고 기기를 다시 켜도 그대로입니다
 * (iOS 26.5 시뮬레이터, A191 ⑦).
 */
export const withIosSplashNames: ConfigPlugin = (config) =>
  withFinalizedMod(config, [
    'ios',
    async (mod) => {
      const source = IOSConfig.Paths.getSourceRoot(mod.modRequest.projectRoot);
      for (const { name, flutterName, kind } of FLUTTER_NAMES) {
        const assets = join(source, 'Images.xcassets');
        await rm(join(assets, `${flutterName}.${kind}`), { recursive: true, force: true });
        await rename(join(assets, `${name}.${kind}`), join(assets, `${flutterName}.${kind}`));
      }
      const storyboard = join(source, 'SplashScreen.storyboard');
      await writeFile(storyboard, renameToFlutter(await readFile(storyboard, 'utf8')));
      return mod;
    },
  ]);

export function renameToFlutter(storyboard: string): string {
  return FLUTTER_NAMES.reduce((xml, { name, flutterName }) => {
    if (!xml.includes(`name="${name}"`)) throw new Error(`시작 화면에 ${name}이 없습니다`);
    return xml.replaceAll(`"${name}"`, `"${flutterName}"`);
  }, storyboard);
}
